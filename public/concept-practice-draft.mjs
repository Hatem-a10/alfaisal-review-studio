function promptIdentity(question) {
 return [question.question, question.bookletDisplayStem, question.caseText, question.image, question.figures];
}

function correctOptions(question) {
 const indexes = [question.answer, ...(question.acceptedAnswers || [])];
 return [...new Set(indexes.map(index => question.options[index]))].sort();
}

export function snapshotConceptQuestions(questions) {
 return questions.map(question => ({
  ...question,
  options: [...question.options],
  ...(question.acceptedAnswers ? {acceptedAnswers: [...question.acceptedAnswers]} : {}),
  ...(question.figures ? {figures: question.figures.map(figure => ({...figure}))} : {}),
 }));
}

export function conceptQuestionsChanged(before, after) {
 const identity = questions => questions.map(question => [
  question.id, promptIdentity(question), question.options, question.answer,
  question.acceptedAnswers, question.removedChoices, question.preserveOptionOrder,
 ]);
 return JSON.stringify(identity(before)) !== JSON.stringify(identity(after));
}

export function reconcileConceptDraft(previous, next) {
 const previousIndexes = new Map(previous.questions.map((question, index) => [question.id, index]));
 next.questions.forEach((question, index) => {
  const oldIndex = previousIndexes.get(question.id);
  if (oldIndex === undefined) return;
  const old = previous.questions[oldIndex];
  if (JSON.stringify(promptIdentity(old)) !== JSON.stringify(promptIdentity(question))) return;
  const map = old.options.map(option => question.options.indexOf(option));
  if (map.length !== question.options.length || map.includes(-1) || new Set(map).size !== map.length) return;
  if (JSON.stringify(correctOptions(old)) !== JSON.stringify(correctOptions(question))) return;
  const order = previous.orders[oldIndex];
  if (!question.preserveOptionOrder && order?.length === map.length &&
      new Set(order).size === map.length && order.every(choice => Number.isInteger(map[choice]))) {
   next.orders[index] = order.map(choice => map[choice]);
  }
  const answer = previous.answers[oldIndex];
  if (Number.isInteger(map[answer]) && !question.removedChoices?.includes(map[answer])) next.answers[index] = map[answer];
 });
 return next;
}
