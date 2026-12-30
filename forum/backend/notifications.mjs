// Personal events have a UUID recipient. Shared moderation events have one
// row and separate read receipts, so a new moderator sees unfinished work.
export function notifications(db){
 const run=(sql,...args)=>db.prepare(sql).run(...args);
 const get=(sql,...args)=>db.prepare(sql).get(...args);
 // Existing inboxes required a post. A follow is addressed to a player instead.
 const upgrade=db.prepare('PRAGMA table_info(notifications)').all().some(c=>c.name==='post_id'&&c.notnull);
 db.exec('BEGIN IMMEDIATE');
 try{
 if(upgrade)db.exec(`
   CREATE TEMP TABLE saved_reads AS SELECT * FROM notification_reads;
   DROP TABLE notification_reads;
   ALTER TABLE notifications RENAME TO old_inbox;
 `);
 db.exec(`
 CREATE TABLE IF NOT EXISTS notifications(
   id INTEGER PRIMARY KEY AUTOINCREMENT,
   recipient TEXT NOT NULL, actor TEXT NOT NULL REFERENCES players(id),
   kind TEXT NOT NULL, post_id INTEGER REFERENCES posts(id),
   reply_id INTEGER REFERENCES replies(id), report_id INTEGER REFERENCES reports(id),
   created_at INTEGER NOT NULL
 );
 CREATE TABLE IF NOT EXISTS notification_reads(
   player_id TEXT NOT NULL REFERENCES players(id),
   event_id INTEGER NOT NULL REFERENCES notifications(id) ON DELETE CASCADE,
   PRIMARY KEY(player_id,event_id)
 );
 `);
 if(upgrade)db.exec(`
   INSERT INTO notifications SELECT * FROM old_inbox;
   UPDATE sqlite_sequence SET seq=max(seq,coalesce((SELECT seq FROM sqlite_sequence WHERE name='old_inbox'),0)) WHERE name='notifications';
   INSERT INTO notification_reads SELECT * FROM saved_reads;
   DROP TABLE old_inbox;
   DROP TABLE saved_reads;
 `);
 db.exec(`
 CREATE INDEX IF NOT EXISTS inbox_pending_replies ON replies(status) WHERE status='pending';
 CREATE INDEX IF NOT EXISTS inbox_pending_reports ON reports(status) WHERE status='pending';
 CREATE INDEX IF NOT EXISTS inbox_recipient ON notifications(recipient,id DESC);
 CREATE INDEX IF NOT EXISTS inbox_thread ON notifications(post_id,reply_id);
 CREATE INDEX IF NOT EXISTS inbox_report ON notifications(report_id);
 CREATE INDEX IF NOT EXISTS inbox_receipts ON notification_reads(event_id);
 CREATE UNIQUE INDEX IF NOT EXISTS inbox_review_post ON notifications(post_id) WHERE kind='review_post';
 CREATE UNIQUE INDEX IF NOT EXISTS inbox_review_reply ON notifications(reply_id) WHERE kind='review_reply';
 CREATE UNIQUE INDEX IF NOT EXISTS inbox_review_report ON notifications(report_id) WHERE kind='report';
 `);
 // Populate outstanding work after an upgrade, without replaying old interactions.
 db.exec(`
 INSERT OR IGNORE INTO notifications(recipient,actor,kind,post_id,created_at)
   SELECT 'staff',player_id,'review_post',id,created_at FROM posts WHERE status='pending';
 INSERT OR IGNORE INTO notifications(recipient,actor,kind,post_id,reply_id,created_at)
   SELECT 'staff',player_id,'review_reply',post_id,id,created_at FROM replies WHERE status='pending';
 INSERT OR IGNORE INTO notifications(recipient,actor,kind,post_id,reply_id,report_id,created_at)
   SELECT 'staff',r.player_id,'report',coalesce(y.post_id,r.target_id),y.id,r.id,r.created_at
   FROM reports r LEFT JOIN replies y ON r.target_type='reply' AND y.id=r.target_id WHERE r.status='pending';
 `);
 db.exec('COMMIT');
 }catch(error){db.exec('ROLLBACK');throw error}
 function send(to,actor,kind,post,reply=null,report=null){
   if(to===actor)return;
   run('INSERT INTO notifications(recipient,actor,kind,post_id,reply_id,report_id,created_at) VALUES(?,?,?,?,?,?,unixepoch())',
     to,actor,kind,post,reply,report);
 }
 function publishedReply(id){
   const r=get(`SELECT r.player_id,r.post_id,p.player_id AS author,y.player_id AS parent
    FROM replies r JOIN posts p ON p.id=r.post_id LEFT JOIN replies y ON y.id=r.parent_id AND y.status='published'
    WHERE r.id=?`,id);
   if(r.parent)send(r.parent,r.player_id,'reply',r.post_id,id);
   if(r.author!==r.parent)send(r.author,r.player_id,'comment',r.post_id,id);
 }
 function moderate(table,row,next){
   const reply=table==='replies';
   if(row.status==='pending'){
     run(reply?"DELETE FROM notifications WHERE kind='review_reply' AND reply_id=?"
              :"DELETE FROM notifications WHERE kind='review_post' AND post_id=?",row.id);
     if(reply&&next==='published')publishedReply(row.id);
   }
 }
 function like(type,row,actor,remove){
   const post=type==='post'?row.id:row.post_id,reply=type==='reply'?row.id:null;
   if(remove)run("DELETE FROM notifications WHERE kind='like' AND post_id=? AND reply_id IS ? AND actor=?",post,reply,actor);
   else send(row.player_id,actor,'like',post,reply);
 }
 // Apply visibility again on reads, including after a post is hidden or a role changes.
 const from=` FROM notifications n LEFT JOIN posts p ON p.id=n.post_id
   LEFT JOIN replies r ON r.id=n.reply_id LEFT JOIN reports f ON f.id=n.report_id
   LEFT JOIN notification_reads seen ON seen.event_id=n.id AND seen.player_id=? `;
 const where=` WHERE n.recipient IN (?,?) AND n.actor<>? AND
   (CASE n.kind
     WHEN 'follow' THEN 1
     WHEN 'review_post' THEN p.status='pending' AND (p.category!='recommend' OR ?)
     WHEN 'review_reply' THEN p.status='published' AND r.status='pending'
     WHEN 'report' THEN f.status='pending'
     ELSE p.status='published' AND (n.reply_id IS NULL OR r.status='published')
    END)`;
 function inbox(uid,canManage,owner=false){
   const args=[uid,uid,canManage?'staff':uid,uid,+owner];
   function summary(){
     const data=get(`SELECT count(*) AS unread,
     count(*) FILTER(WHERE n.recipient='staff') AS management,
     count(*) FILTER(WHERE n.kind='follow') AS follows,
     count(*) FILTER(WHERE n.kind='like') AS likes,
     count(*) FILTER(WHERE n.kind IN ('comment','reply')) AS replies,
     coalesce(max(n.id),0) AS latest`+from+where+' AND seen.event_id IS NULL',...args);
     if(canManage)data.pending=get(`SELECT
       (SELECT count(*) FROM posts WHERE status='pending' AND category!='recommend') AS posts,
       (SELECT count(*) FROM posts WHERE status='pending' AND category='recommend' AND ?) AS recommend,
       (SELECT count(*) FROM replies WHERE status='pending') AS replies,
       (SELECT count(*) FROM reports WHERE status='pending') AS reports`,+owner);
     return data;
   }
   const filters={all:'',follows:" AND n.kind='follow'",likes:" AND n.kind='like'",replies:" AND n.kind IN ('comment','reply')",management:" AND n.recipient='staff'"};
   function list(page,group){
     const result=page(`SELECT n.id,n.kind,p.category,n.post_id,n.reply_id,n.report_id,n.created_at,
       seen.event_id IS NULL AS unread,a.nickname,a.avatar,a.role,a.id AS player_id,
       substr(COALESCE(NULLIF(p.title,''),p.body),1,80) AS title,
       substr(CASE WHEN n.kind='report' THEN f.reason ELSE r.body END,1,100) AS excerpt`
       +from+' JOIN players a ON a.id=n.actor '+where+filters[group]+' ORDER BY n.id DESC',...args);
     return {...result,...summary()};
   }
   function mark(group,id,through){
     run('INSERT OR IGNORE INTO notification_reads(player_id,event_id) SELECT ?,n.id'+from+where+
       filters[group]+(id?' AND n.id=?':' AND n.id<=?')+' AND seen.event_id IS NULL',uid,...args,id||through);
     return summary();
   }
   return {summary,list,mark};
 }
 return {send,publishedReply,moderate,like,inbox,
   resolve:id=>run('DELETE FROM notifications WHERE report_id=?',id)};
}
