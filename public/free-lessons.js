// The one free lesson: every teacher without a subscription can open it and download it in full
// (presentation, ҚМЖ, animation). Keep exactly one entry: 'subject:grade:lesson'.
window.GOTAB_FREE_LESSONS = [
  'algebra:11:16'   // Нақты көрсеткішті дәрежелік функцияның туындысы мен интегралы
];
window.isGotabFreeLesson = (subject, grade, lessonNum) => window.GOTAB_FREE_LESSONS.includes(`${subject}:${grade}:${lessonNum}`);
