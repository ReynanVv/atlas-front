import test from 'node:test'
import assert from 'node:assert/strict'
import { validateAnalyticsResponse } from '../src/analytics/validate-response.js'
const valid={summary:{sessions:0},exercises:[],sessions:[],weekly:[],muscles:[],calendar:[],alerts:[]}
test('rejects legacy fallback HTML decoded as empty object and unexpected analytics payloads',()=>{
  for(const payload of [{},null,'<html>',{summary:{sessions:0}}])assert.throws(()=>validateAnalyticsResponse('/analytics/me',payload),/incompatíveis/)
  assert.equal(validateAnalyticsResponse('/analytics/me',valid),valid)
})
test('accepts legitimate empty history and rejects incomplete exercise points',()=>{
  assert.equal(validateAnalyticsResponse('/trainer/students/a/analytics',valid),valid)
  assert.throws(()=>validateAnalyticsResponse('/analytics/me',{...valid,exercises:[{name:'Supino',points:[]}]}),/incompatíveis/)
})
test('trainer dashboard requires a valid student summary and alerts',()=>{
  assert.throws(()=>validateAnalyticsResponse('/trainer/analytics',{}),/incompatíveis/)
  assert.throws(()=>validateAnalyticsResponse('/trainer/analytics',{students:[{name:'Aluno'}]}),/incompatíveis/)
  assert.deepEqual(validateAnalyticsResponse('/trainer/analytics',{students:[]}),{students:[]})
})
test('assessment and goal endpoints require lists rather than generic response objects',()=>{
  for(const path of ['/progress/assessments','/trainer/students/a/goals']){
    assert.deepEqual(validateAnalyticsResponse(path,[]),[])
    assert.throws(()=>validateAnalyticsResponse(path,{}),/incompatíveis/)
  }
})
