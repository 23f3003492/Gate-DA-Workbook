# GATE DA Workbook

840 practice questions for GATE Data Science & AI, sorted by topic and from easy to hard. Every question has a step-by-step solution.

**[Open the workbook](https://23f3003492.github.io/Gate-DA-Workbook/)**. It is free and needs no account.

[![Home page of the workbook](assets/preview.png)](https://23f3003492.github.io/Gate-DA-Workbook/)

## What you can do

- **Practise by topic.** 30 topics, each split into Basics, Standard and Challenge. You see right away whether your answer is correct, and how to solve the question.
- **Search all questions**, and filter them by level, type or result.
- **Take a mock test** of 10 to 65 questions with a timer and GATE-style marking.
- **Follow your progress** and see which topics to revise. Progress is saved only in your browser.
- **Use it anywhere.** It works on phones, in light and dark mode, and offline if you choose "Save for offline".

## PDF workbooks

| Workbook | Questions | Pages |
|---|---|---|
| [Linear Algebra](workbooks/linear-algebra-workbook.pdf) | 205 | 67 |
| [Probability & Statistics](workbooks/probability-statistics-workbook.pdf) | 325 | 69 |
| [Machine Learning](workbooks/machine-learning-workbook.pdf) | 310 | 84 |

Some answers have been corrected on the website since the PDFs were made. If the two differ, trust the website. Nine questions cannot be answered as printed. The website explains why and does not mark them.

## Found a mistake?

Please [open an issue](https://github.com/23f3003492/Gate-DA-Workbook/issues) with the subject and the question number in the PDF. The number is also in the link of each question: `#/q/la-78` is Linear Algebra 78.

## Changing the content

The site is plain HTML, CSS and JavaScript. There is nothing to install or build, and every push to `main` updates the website.

| File | What it holds |
|---|---|
| `js/data.js` | Questions: type, marks, answer and PDF page |
| `js/solutions.js` | Step-by-step solutions |
| `js/topics.js` | The topic and level of each question |
| `js/app.js`, `css/style.css` | How the site works and looks |
| `assets/q/` | Question images |
| `sw.js` | Offline use and updates |

To correct an answer, find the question in `js/data.js` by its number (`"n":78`) and change `"a"`. For several correct options, write the letters together, such as `"AC"`.

To try it on your computer, run this in the project folder and open http://localhost:8000:

```
python -m http.server
```

## Credits

Made by Anmol Kansal: [YouTube](https://youtube.com/@AnmolKansal-w6x), [LinkedIn](https://linkedin.com/in/anmolkansal2005).

The questions were collected and compiled from various sources. No ownership of the original content is claimed.
