import test from 'node:test';
import assert from 'node:assert/strict';
import {WORKBENCH_PANES,DEFAULT_PANE,PANE_OF_TOP_TAB,STORAGE_KEY,normalizePane,paneLabel,widthOnlyCondition,splitSelectors,scopeSelector,containerRuleText,openPane,notify} from './public/ccu-workbench.js';

test('four small tabs, each with a Chinese and an English label',()=>{
 assert.deepEqual(WORKBENCH_PANES.map(([id])=>id),['planner','hangar','community','snapshot']);
 assert.equal(DEFAULT_PANE,'planner');
 assert.equal(WORKBENCH_PANES[0][0],DEFAULT_PANE,'the first tab is the default');
 assert.equal(paneLabel('hangar'),'我的机库');
 assert.equal(paneLabel('hangar',true),'My hangar');
 assert.equal(paneLabel('nope'),'');
 assert.equal(normalizePane('snapshot'),'snapshot');
 assert.equal(normalizePane('quotes'),null);
 assert.equal(normalizePane('feedback'),'community');
 assert.equal(normalizePane(undefined),null);
});

test('every old top tab that has a twin maps to exactly one small tab',()=>{
 assert.deepEqual(Object.keys(PANE_OF_TOP_TAB).sort(),['community-feedback','planner','quotes','wb']);
 for(const pane of Object.values(PANE_OF_TOP_TAB))assert.ok(WORKBENCH_PANES.some(([id])=>id===pane),pane);
 assert.equal(STORAGE_KEY,'dsa-ccu-workbench');
});

test('only width-only media conditions become container conditions',()=>{
 assert.equal(widthOnlyCondition('(max-width: 850px)'),'(max-width: 850px)');
 assert.equal(widthOnlyCondition('(max-width: 600px) and (max-width: 400px)'),'(max-width: 600px) and (max-width: 400px)');
 assert.equal(widthOnlyCondition('(max-width: 600px), (max-width: 900px)'),'(max-width: 600px), (max-width: 900px)');
 assert.equal(widthOnlyCondition('(min-width: 1500px)'),null);
 assert.equal(widthOnlyCondition('(max-width: 600px) and (prefers-reduced-motion: reduce)'),null);
 assert.equal(widthOnlyCondition('(max-width: 600px) and (orientation: portrait)'),null);
 assert.equal(widthOnlyCondition('screen'),null);
 assert.equal(widthOnlyCondition(''),null);
 assert.equal(widthOnlyCondition(null),null);
});

test('selector lists split on top-level commas only',()=>{
 assert.deepEqual(splitSelectors('.a, .b:is(.c, .d), [data-x="a,b"]'),['.a','.b:is(.c, .d)','[data-x="a,b"]']);
 assert.deepEqual(splitSelectors('td:nth-child(2), th'),['td:nth-child(2)','th']);
 assert.deepEqual(splitSelectors('.alone'),['.alone']);
 assert.deepEqual(splitSelectors(''),[]);
 assert.deepEqual(splitSelectors(null),[]);
});

test('a mirrored rule matches a docked node, its descendants and nothing else, without adding specificity',()=>{
 assert.equal(scopeSelector('.panel'),':where(.is-docked) :is(.panel), :where(.is-docked):is(.panel)');
 assert.equal(scopeSelector('.a, .b'),':where(.is-docked) :is(.a), :where(.is-docked):is(.a), :where(.is-docked) :is(.b), :where(.is-docked):is(.b)');
 assert.equal(scopeSelector('.box::before'),':where(.is-docked) :is(.box)::before, :where(.is-docked):is(.box)::before');
});

test('one media rule becomes one container rule; nothing is written for rules about the device',()=>{
 const rule=containerRuleText('(max-width: 850px)',[{selectorText:'.grid',cssText:'grid-template-columns: 1fr;'},{selectorText:'.hint',cssText:'display: none;'}]);
 assert.equal(rule,'@container ccu-workbench (max-width: 850px){:where(.is-docked) :is(.grid), :where(.is-docked):is(.grid){grid-template-columns: 1fr;}:where(.is-docked) :is(.hint), :where(.is-docked):is(.hint){display: none;}}');
 assert.equal(containerRuleText('(min-width: 1500px)',[{selectorText:'.grid',cssText:'color: red;'}]),null);
 assert.equal(containerRuleText('(max-width: 850px)',[]),null);
 assert.equal(containerRuleText('(max-width: 850px)',[{selectorText:'',cssText:'color: red;'}]),null);
});

test('openPane outside a page is harmless',()=>{
 assert.equal(openPane('nope'),false);
 assert.equal(openPane('planner'),false);
});

test('notify: one floating notice at a time, a new message restarts the timer, then it fades',async()=>{
 const original=globalThis.document,elements=[];
 globalThis.document={
  getElementById:id=>elements.find(el=>el.id===id)||null,
  createElement:()=>{const el={id:'',className:'',textContent:'',classes:new Set()};el.classList={add(c){el.classes.add(c);},remove(c){el.classes.delete(c);}};el.setAttribute=(name,value)=>{el[name]=value;};return el;},
  body:{append(el){elements.push(el);}}
 };
 try{
  const first=notify('已加入机库。',{hold:5});
  assert.equal(elements.length,1);
  assert.equal(first.id,'dsa-notice');
  assert.equal(first.className,'dsa-notice');
  assert.equal(first.role,'status');
  assert.equal(first.textContent,'已加入机库。');
  assert.ok(first.classes.has('is-shown')&&!first.classes.has('is-leaving'));
  const second=notify('已带入这张库存券。',{hold:80});
  assert.equal(second,first,'the same notice is reused');
  assert.equal(first.textContent,'已带入这张库存券。');
  await new Promise(resolve=>setTimeout(resolve,30));
  assert.ok(first.classes.has('is-shown'),'the first, shorter hold was cancelled by the second message');
  await new Promise(resolve=>setTimeout(resolve,90));
  assert.ok(!first.classes.has('is-shown')&&first.classes.has('is-leaving'),'it fades once the hold is over');
  notify('',{hold:5});
  assert.equal(first.textContent,'已带入这张库存券。','an empty message changes nothing');
 }finally{
  if(original===undefined)delete globalThis.document;else globalThis.document=original;
 }
});
