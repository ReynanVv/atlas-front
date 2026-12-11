import test from 'node:test'
import assert from 'node:assert/strict'
import { visualGender,exerciseImageChoices } from '../src/lib/visual-profile.js'
const exercise={imageUrl:'original-start',imageEndUrl:'original-end',imageVariants:{female:{imageUrl:'female-start',imageEndUrl:'female-end'},male:{imageUrl:'male-start'},neutral:{imageUrl:'neutral-start',imageEndUrl:'neutral-end'}}}
test('selects requested pair, then neutral, then original without mixing images',()=>{
 assert.deepEqual(exerciseImageChoices(exercise,'female'),[{imageUrl:'female-start',imageEndUrl:'female-end'},{imageUrl:'neutral-start',imageEndUrl:'neutral-end'},{imageUrl:'original-start',imageEndUrl:'original-end'}])
 assert.deepEqual(exerciseImageChoices(exercise,'male')[0],{imageUrl:'male-start',imageEndUrl:null})
})
test('defaults to neutral and keeps legacy images without variants',()=>{
 assert.equal(visualGender(undefined),'neutral');assert.equal(visualGender('invalid'),'neutral')
 assert.deepEqual(exerciseImageChoices({imageUrl:'old'},'female'),[{imageUrl:'old',imageEndUrl:null}])
 assert.deepEqual(exerciseImageChoices(null,'male'),[])
})
