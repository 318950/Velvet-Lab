// Only fields on this allowlist are exposed on a player page.
export function profiles(db){
 if(!db.prepare('PRAGMA table_info(players)').all().some(c=>c.name==='bio')){
   db.exec("ALTER TABLE players ADD COLUMN bio TEXT NOT NULL DEFAULT ''");
 }
 db.exec(`
 CREATE TABLE IF NOT EXISTS follows(
   follower TEXT NOT NULL REFERENCES players(id), target TEXT NOT NULL REFERENCES players(id),
   created_at INTEGER NOT NULL, PRIMARY KEY(follower,target), CHECK(follower<>target)
 );
 CREATE INDEX IF NOT EXISTS follows_target ON follows(target,created_at DESC);
 CREATE INDEX IF NOT EXISTS follows_recent ON follows(follower,created_at DESC);
 `);
 const get=(sql,...args)=>db.prepare(sql).get(...args);
 const fields=`p.id AS player_id,p.nickname,p.avatar,p.side,p.role,p.bio,
   EXISTS(SELECT 1 FROM follows WHERE follower=? AND target=p.id) AS following,
   EXISTS(SELECT 1 FROM follows WHERE target=? AND follower=p.id) AS follows_me`;
 function load(uid,id,tab,list){
   const user=get(`SELECT ${fields},p.created_at,
    (SELECT count(*) FROM follows WHERE follower=p.id) AS following_count,
    (SELECT count(*) FROM follows WHERE target=p.id) AS followers,
    (SELECT count(*) FROM posts WHERE status='published' AND player_id=p.id) AS posts,
    (SELECT count(*) FROM replies r JOIN posts t ON t.id=r.post_id WHERE r.status='published' AND t.status='published' AND r.player_id=p.id) AS replies,
    (SELECT count(*) FROM posts t JOIN likes l ON l.target_type='post' AND l.target_id=t.id WHERE t.player_id=p.id AND t.status='published')+
    (SELECT count(*) FROM replies r JOIN posts t ON t.id=r.post_id JOIN likes l ON l.target_type='reply' AND l.target_id=r.id
     WHERE r.player_id=p.id AND r.status='published' AND t.status='published') AS likes
    FROM players p WHERE p.id=?`,uid,uid,id);
   if(!user)return null;
   let rows;
   if(tab==='posts'){
     rows=list(`SELECT t.id,t.category,t.title,t.body,t.created_at,t.ref,t.pinned,
     (SELECT count(*) FROM replies WHERE post_id=t.id AND status='published') AS replies,
     (SELECT count(*) FROM likes WHERE target_type='post' AND target_id=t.id) AS likes
     FROM posts t WHERE t.player_id=? AND t.status='published' ORDER BY t.id DESC`,id);
   }else if(tab==='replies'){
     rows=list(`SELECT r.id,r.post_id,r.body,r.created_at,t.category,substr(coalesce(nullif(t.title,''),t.body),1,80) AS title,
     (SELECT count(*) FROM likes WHERE target_type='reply' AND target_id=r.id) AS likes
     FROM replies r JOIN posts t ON t.id=r.post_id
     WHERE r.player_id=? AND r.status='published' AND t.status='published' ORDER BY r.id DESC`,id);
   }else{
     const [source,dest]=tab==='followers'?['target','follower']:['follower','target'];
     rows=list(`SELECT ${fields} FROM follows f JOIN players p ON p.id=f.${dest}
     WHERE f.${source}=? ORDER BY f.created_at DESC,f.rowid DESC`,uid,uid,id);
   }
   return {user,...rows};
 }
 function follow(uid,id,add,events){
   if(add){
     const result=db.prepare('INSERT OR IGNORE INTO follows(follower,target,created_at) VALUES(?,?,unixepoch())').run(uid,id);
     if(result.changes)events.send(id,uid,'follow',null);
   }else{
     db.prepare('DELETE FROM follows WHERE follower=? AND target=?').run(uid,id);
     db.prepare("DELETE FROM notifications WHERE kind='follow' AND actor=? AND recipient=?").run(uid,id);
   }
   return get(`SELECT ${fields},(SELECT count(*) FROM follows WHERE target=p.id) AS followers FROM players p WHERE p.id=?`,uid,uid,id);
 }
 return {load,follow};
}
