import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {themes,pets,poses,resolveTheme,themeId,petId,petAsset,contrast,petPose} from '../themes.js';
test('six themes, contrast and manual/automatic priority',()=>{
  assert.equal(themes.length,6);assert.deepEqual(themes.filter(t=>t.isDark).map(t=>t.id),['night','dawn','sunset']);assert.equal(themeId('invalid'),'auto');
  for(const t of themes){assert.equal(t.background.length,3);for(const color of [t.ink,t.muted,t.accent])assert.ok(contrast(color,t.card)>=4.5,t.id+color);assert.ok(contrast(t.ink,t.accentSoft)>=4.5,t.id);assert.equal(resolveTheme(t.id,'night',true).id,t.id);}
  assert.equal(resolveTheme('auto','auto',false).id,'day');assert.equal(resolveTheme('auto','auto',true).id,'night');assert.equal(resolveTheme('auto','day',true).id,'day');assert.equal(resolveTheme('auto','night',false).id,'night');
});
test('eight pets, all five RGBA PNGs',()=>{
  assert.deepEqual(pets,['cat','dog','bear','mouse','penguin','fox','owl','jerboa']);assert.equal(petId('missing'),'cat');
  for(const p of pets)for(const pose of poses){const b=readFileSync(new URL('../'+petAsset(p,pose),import.meta.url));assert.equal(b.readUInt32BE(16),336);assert.equal(b.readUInt32BE(20),300);assert.equal(b[24],8);assert.equal(b[25],6);}
});
test('presentation-only state mapping',()=>{
 const today=Array(48).fill(1),yesterday=Array(48).fill(1),tomorrow=Array(48).fill(1);today.fill(2,10,20);
 assert.equal(petPose({state:1,today,minute:0}),'happy');
 assert.equal(petPose({state:0,emergency:true,today,minute:300}),'cry');
 assert.equal(petPose({state:2,previous:yesterday,today,tomorrow,minute:301}),'sleep');
 assert.equal(petPose({state:2,previous:yesterday,today,tomorrow,minute:485}),'sad');
 assert.equal(petPose({state:2,previous:yesterday,today,tomorrow,minute:575}),'wake');
});
