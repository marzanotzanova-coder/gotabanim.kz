'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const {asset,makeTicket,checkTicket}=require('../lesson-media');
const secret='integration-test-secret-not-used-in-deployments';
test('valid JPEG and MP4 use only permitted storage buckets',()=>{
  assert.equal(asset('lesson-videos','grade11/algebra/lesson16/slides/slide.jpg').type,'image/jpeg');
  assert.equal(asset('lesson-videos','grade11/lesson16/video.mp4').type,'video/mp4');
  assert.equal(asset('slide-previews','diagram.png').type,'image/png');
  assert.equal(asset('other','slide.png'),null);
  for (const path of ['../slide.jpg','a//slide.jpg','a/./slide.jpg','a\\slide.jpg','slide.html','a\nslide.jpg']) assert.equal(asset('lesson-videos',path),null);
});
test('tickets are path-bound, workspace-secret-bound and expire',()=>{
  const x=asset('lesson-videos','grade11/lesson16/video.mp4');
  const token=makeTicket(x,secret,1000);
  assert.deepEqual(checkTicket(token,secret,500),x);
  assert.equal(checkTicket(token+'a',secret,500),null);
  assert.equal(checkTicket(token,secret,99),null);
  assert.equal(checkTicket(token,secret,1000),null);
  assert.equal(checkTicket(token,secret+'different',500),null);
});
