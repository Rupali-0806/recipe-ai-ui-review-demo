// The CT quiz that follows each lesson's MathLab. Every capsule has a bank
// of 10 questions: for the 54 capsules these are Q1–Q10 of the "Maths
// capsule question bank" PDF (Maths_54_Capsules_Question_Bank.pdf) with the
// PDF's own answer key as the correct option; Q1–Q7 practise the lesson's
// computation and Q8–Q10 check concepts and misconceptions. Each student
// sees 5 of them (see pick.ts).

export type QuizItem = {
  /** The question as shown (the PDF wording, tidied for a multiple-choice screen). */
  q: string;
  /** The correct option, from the PDF's answer key. */
  a: string;
  /** Three wrong options, each a common mistake for this question. */
  d: [string, string, string];
  /** One line shown after answering: why the correct option is right. */
  why: string;
};
