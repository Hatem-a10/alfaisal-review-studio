import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';

// While Settings is open the page behind it pauses its animations. Dialogs opened on top of Settings
// (the Control Center, confirmations, the question editor) fade in from opacity 0, so they must keep
// running or they stay invisible and block the page.
test('Settings page pause leaves dialogs animating',()=>{
 const css=readFileSync(new URL('../public/settings-menu.css',import.meta.url),'utf8');
 const rules=css.split('}').filter(rule=>rule.includes('animation-play-state:paused'));
 assert.ok(rules.length>0,'the page pause rule is present');
 for(const rule of rules){
  for(const selector of rule.slice(0,rule.indexOf('{')).split(/,(?![^()]*\))/).map(s=>s.trim()).filter(Boolean)){
   assert.match(selector,/:not\(dialog,dialog \*/,'pause selector must exclude dialogs: '+selector);
  }
 }
});
