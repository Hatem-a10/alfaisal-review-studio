import {existsSync,readFileSync} from 'node:fs';
import test from 'node:test';
import assert from 'node:assert/strict';
import {assembledLearning} from '../scripts/assembled-learning.mjs';
import {lessonStudyPages, molBites, renderMolBite} from '../public/lesson-study-pages.mjs';

test('every MOL chapter has its own ungraded bite and worked answer',()=>{
 const {teaching:{guides}}=assembledLearning();
 const seen=new Set(), questions=new Set();
 for(let i=1;i<=28;i++){
  const id='MOL-'+i, sections=guides[id].sections;
  for(const page of lessonStudyPages(id,sections)){
   const key=sections[page.indices[0]].id, bite=molBites[key];
   assert.ok(bite,key);
   assert.ok(!seen.has(key)&&!questions.has(bite.question),key);
   seen.add(key);
   questions.add(bite.question);
   for(const prop of ['title','reading','intro','mechanism','question','answer'])assert.ok(bite[prop]?.trim(),key+' '+prop);
   const html=renderMolBite(bite,String);
   assert.ok(html.includes('<details><summary>Show the reasoning</summary><p>'+bite.answer+'</p></details>'));
   assert.doesNotMatch(html,/data-guide-read|data-answer|<script/);
   if(bite.tip){
    assert.ok(new Set(bite.papers.map(p=>p.split(' ')[1])).size>=2,key);
    for(const paper of bite.papers)assert.match(paper,/^Batch \d+ (midterm|final) p\. [1-9]\d*$/);
   }
  }
 }
 assert.deepEqual(seen,new Set(Object.keys(molBites)));
});
test('the four lecture pairs in the final review each have one ungraded short answer',()=>{
 const pairs=Object.values(molBites).filter(bite=>bite.saq);
 assert.deepEqual(pairs.map(b=>b.saq.pair),['15–16','17–18','19–20','21–22']);
 for(const bite of pairs){
  const html=renderMolBite(bite,String);
  assert.equal(bite.saq.points.length,3);
  assert.ok(bite.saq.points.every(point=>html.includes(point)));
 }
});

test('all 86 reading pages include a sourced illustration and an explanation before the check',()=>{
 const bites=Object.values(molBites);
 assert.equal(bites.length,86);
 const manifest=readFileSync('lib/site-assets-manifest.ts','utf8');
 for(const bite of bites){
  const {figure,heading,detail,application}=bite.teaching;
  const html=renderMolBite(bite,String,f=>'<img src="'+f.image+'">');
  assert.ok(figure.caption&&figure.credit&&figure.width>0&&figure.height>0,bite.title);
  if(figure.image.startsWith('/api/site-assets/')){
   assert.ok(manifest.includes(figure.image.slice('/api/site-assets/'.length)),figure.image);
  }else assert.ok(existsSync('public'+figure.image),figure.image);
  assert.ok(html.includes(figure.image)&&html.includes(heading)&&html.includes(detail));
  assert.ok(html.indexOf(figure.image)<html.indexOf('Check yourself'));
  if(application)assert.ok(html.includes(application.body)&&html.includes(application.reading));
 }
});
