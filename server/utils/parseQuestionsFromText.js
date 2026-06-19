/**
 * Parses MCQ questions from raw PDF text.
 *
 * Expected format per question:
 *
 *   Q1. What is the capital of France?
 *   A) London
 *   B) Paris
 *   C) Berlin
 *   D) Madrid
 *   Answer: B
 *   Marks: 2
 *
 * - "Marks:" line is optional (defaults to 1)
 * - 2-6 options supported (A-F)
 * - Blank lines between questions are ignored
 *
 * Returns: { questions: [...], errors: [...] }
 *   errors contains warnings for questions that couldn't be fully parsed
 *   (e.g. missing Answer line) so the faculty can fix them before saving.
 */

export function parseQuestionsFromText(rawText) {
  const questions = [];
  const errors    = [];

  // Normalize line endings, split into lines, drop pure-empty trailing lines
  const lines = rawText
    .replace(/\r\n/g, "\n")
    .split("\n")
    .map((l) => l.trim());

  // Regexes
  const qStartRe   = /^Q\.?\s*(\d+)[\.\)]\s*(.+)$/i;     // "Q1. text" or "Q.1) text"
  const optionRe   = /^([A-F])[\.\)]\s*(.+)$/i;           // "A) text" or "A. text"
  const answerRe   = /^Answer\s*[:\-]\s*([A-F])\b/i;      // "Answer: B"
  const marksRe    = /^Marks?\s*[:\-]\s*(\d+)/i;          // "Marks: 2"

  let current = null;       // question being built
  let qIndex  = 0;

  const pushCurrent = () => {
    if (!current) return;
    qIndex++;

    const optionTexts = current.options.map((o) => o.text);
    const missing = [];

    if (!current.question.trim())        missing.push("question text");
    if (optionTexts.length < 2)          missing.push("at least 2 options");
    if (!current.correctLetter)          missing.push("Answer line");

    if (missing.length > 0) {
      errors.push(`Question ${qIndex} ("${current.question.slice(0, 40) || "untitled"}") is missing: ${missing.join(", ")}`);
    }

    // Resolve correct answer text from the letter
    let correctAnswer = "";
    if (current.correctLetter) {
      const match = current.options.find(
        (o) => o.letter.toUpperCase() === current.correctLetter.toUpperCase()
      );
      if (match) {
        correctAnswer = match.text;
      } else {
        errors.push(`Question ${qIndex}: Answer letter "${current.correctLetter}" does not match any option`);
      }
    }

    questions.push({
      question:      current.question.trim(),
      options:       optionTexts,
      correctAnswer,
      marks:         current.marks || 1,
    });

    current = null;
  };

  for (const line of lines) {
    if (!line) continue; // skip blank lines

    const qMatch = line.match(qStartRe);
    if (qMatch) {
      pushCurrent(); // save previous question before starting new one
      current = {
        question:      qMatch[2],
        options:       [],
        correctLetter: "",
        marks:         1,
      };
      continue;
    }

    if (!current) continue; // ignore stray lines before first "Q1."

    const optMatch = line.match(optionRe);
    if (optMatch) {
      current.options.push({ letter: optMatch[1], text: optMatch[2].trim() });
      continue;
    }

    const ansMatch = line.match(answerRe);
    if (ansMatch) {
      current.correctLetter = ansMatch[1];
      continue;
    }

    const marksMatch = line.match(marksRe);
    if (marksMatch) {
      current.marks = parseInt(marksMatch[1], 10) || 1;
      continue;
    }

    // Otherwise: treat as continuation of the question text
    // (handles questions that wrap onto a second line)
    current.question += " " + line;
  }

  pushCurrent(); // flush last question

  return { questions, errors };
}
