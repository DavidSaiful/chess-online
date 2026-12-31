import {test} from 'node:test';
import assert from 'node:assert/strict';
import {formatStamp,parseStamp,parseEditorLyrics,inspectRows,sortRows,exportLrc,exportText,previewIndex} from '../src/utils/lrcEditor.js';

test('timestamp roundtrip including minute rollover',()=>{
 assert.equal(formatStamp(59.999),'01:00.00');
 assert.equal(formatStamp(0),'00:00.00');
 assert.equal(parseStamp('02:03.45'),123.45);
 assert.equal(parseStamp('00:60.00'),null);
 assert.equal(parseStamp('n/a'),null);
 assert.equal(parseStamp(''),null);
});
test('import mixed LRC and TXT without dropping unsynced lines',()=>{
 const rows=parseEditorLyrics('[ti:Test]\n[offset:100]\n[00:12.50]First\nSecond\n[00:20.00]Third');
 assert.deepEqual(rows,[{text:'First',stamp:'00:12.60'},{text:'Second',stamp:''},{text:'Third',stamp:'00:20.10'}]);
 assert.equal(inspectRows(rows).canLrc,false);
 assert.equal(exportText(rows),'First\nSecond\nThird');
 assert.throws(()=>exportLrc(rows));
});
test('multiple timestamps, sort, export and karaoke preview',()=>{
 const rows=parseEditorLyrics('[00:02.00][00:01.00]Test A\n[00:03.50]Test B');
 assert.deepEqual(rows.map(r=>r.stamp),['00:01.00','00:02.00','00:03.50']);
 assert.equal(exportLrc(rows),'[00:01.00]Test A\n[00:02.00]Test A\n[00:03.50]Test B');
 assert.equal(previewIndex(rows,.9),-1);
 assert.equal(previewIndex(rows,2.5),1);
 assert.equal(previewIndex(rows,4),2);
});
test('invalid time, duration, order, and blank rows',()=>{
 const rows=[{text:'A',stamp:'00:05.00'},{text:'B',stamp:'00:03.00'},{text:'',stamp:''}];
 assert.equal(inspectRows(rows).canLrc,false);
 assert.equal(inspectRows(sortRows(rows),6).canLrc,true);
 assert.equal(inspectRows(sortRows(rows),4).canLrc,false);
 assert.equal(inspectRows([{text:'A',stamp:'bad'}]).canLrc,false);
 assert.equal(inspectRows([]).canLrc,false);
});
