import {test} from 'node:test';
import assert from 'node:assert/strict';
import {parseLyrics,activeLyric,repeatAfterEnd} from '../src/utils/musicLibrary.js';
test('LRC: tags, fractional timestamps, offset, and ordering',()=>{
 const rows=parseLyrics('[ar:Artist]\n[offset:100]\n[00:02.00][00:01.5]a\n[00:00.250]b');
 assert.deepEqual(rows,[{time:.35,text:'b'},{time:1.6,text:'a'},{time:2.1,text:'a'}]);
 assert.equal(activeLyric(rows,1.8),1);
 assert.equal(activeLyric(rows,.1),-1);
});
test('plain lyrics remain untimed',()=>{
 assert.deepEqual(parseLyrics('First\n\nSecond'),[{time:null,text:'First'},{time:null,text:'Second'}]);
 assert.equal(activeLyric(parseLyrics('First'),100),-1);
});
test('repeat stops exactly at 1, 5, and 10; infinite continues',()=>{
 for(const limit of [1,5,10]){
  let count=0, result;
  do{result=repeatAfterEnd(count,String(limit));count=result.count;}while(result.replay);
  assert.equal(count,limit);
 }
 assert.deepEqual(repeatAfterEnd(50,'infinite'),{count:51,replay:true});
});
