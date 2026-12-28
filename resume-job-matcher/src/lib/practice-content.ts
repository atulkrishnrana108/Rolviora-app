export type Question = { prompt: string; options: string[]; answer: number; explanation: string };
export const quizzes: Record<string, Question[]> = {
  "Frontend": [
    { prompt:"Which HTML element represents the main content of a page?", options:["<aside>","<main>","<footer>","<nav>"], answer:1, explanation:"The main element identifies the document's primary content." },
    { prompt:"What does a React key help identify?", options:["A list item's identity across renders","A component's CSS color","A network request","A browser cookie"], answer:0, explanation:"Stable keys help React reconcile list items." },
    { prompt:"Which CSS property controls the direction of a flex container?", options:["align-items","display","flex-direction","gap"], answer:2, explanation:"flex-direction sets the main axis." },
    { prompt:"What should an accessible form input have?", options:["Only a placeholder","A programmatically associated label","A fixed width","An animation"], answer:1, explanation:"An associated label gives the input an accessible name." }
  ],
  "Python": [
    { prompt:"Which Python type is immutable?", options:["list","dict","set","tuple"], answer:3, explanation:"A tuple's structure cannot be changed after creation." },
    { prompt:"What does len([2, 4, 6]) return?", options:["2","3","6","12"], answer:1, explanation:"len returns the number of items." },
    { prompt:"Which construct handles a raised exception?", options:["try / except","if / else","for / in","with / as"], answer:0, explanation:"An except block can handle matching exceptions." },
    { prompt:"Which expression creates a dictionary?", options:["[1, 2]","(1, 2)","{'a': 1}","{1, 2}"], answer:2, explanation:"A dictionary maps keys to values." }
  ],
  "SQL": [
    { prompt:"Which clause filters grouped results?", options:["WHERE","HAVING","ORDER BY","LIMIT"], answer:1, explanation:"HAVING filters groups after aggregation." },
    { prompt:"What does an INNER JOIN return?", options:["All left rows","All right rows","Rows matching the join condition","Only unmatched rows"], answer:2, explanation:"An inner join returns matching rows from both sides." },
    { prompt:"Which expression counts non-null values in email?", options:["COUNT(*)","COUNT(email)","SUM(email)","DISTINCT(*)"], answer:1, explanation:"COUNT(column) excludes null values." },
    { prompt:"Which clause sorts results descending?", options:["GROUP BY","ORDER BY column DESC","WHERE DESC","ORDER DESC column"], answer:1, explanation:"ORDER BY with DESC sorts from high to low." }
  ]
};
export const challenges = [
  { id:"frontend-1", topic:"Frontend", title:"Accessible search form", prompt:"Create a search form with a visible label, a search input and a submit button.", hint:"Associate the label's for attribute with the input id.", starter:"<form>\n  <!-- Add your form here -->\n</form>", solution:'<form>\n  <label for="q">Search roles</label>\n  <input id="q" name="q" type="search">\n  <button type="submit">Search</button>\n</form>' },
  { id:"frontend-2", topic:"Frontend", title:"Responsive card grid", prompt:"Make a grid with one column on small screens and three columns from 768px.", hint:"Use CSS grid and a media query.", starter:".cards {\n  display: grid;\n}\n", solution:".cards { display: grid; grid-template-columns: 1fr; gap: 1rem; }\n@media (min-width: 768px) {\n  .cards { grid-template-columns: repeat(3, 1fr); }\n}" },
  { id:"python-1", topic:"Python", title:"Count unique skills", prompt:"Write unique_skills(items) returning sorted unique strings. Example: ['SQL','Python','SQL'] → ['Python','SQL'].", hint:"A set removes duplicates. sorted returns a list.", starter:"def unique_skills(items):\n    pass\n", solution:"def unique_skills(items):\n    return sorted(set(items))\n" },
  { id:"python-2", topic:"Python", title:"Average scores", prompt:"Write average(scores), returning 0 for an empty list and the mean otherwise.", hint:"Check whether the list is empty before dividing.", starter:"def average(scores):\n    pass\n", solution:"def average(scores):\n    return sum(scores) / len(scores) if scores else 0\n" },
  { id:"sql-1", topic:"SQL", title:"Applications by status", prompt:"Given applications(id, status), return each status and its count, ordered by count descending.", hint:"Use GROUP BY status and ORDER BY COUNT(*).", starter:"SELECT\nFROM applications\n", solution:"SELECT status, COUNT(*) AS total\nFROM applications\nGROUP BY status\nORDER BY total DESC;" },
  { id:"sql-2", topic:"SQL", title:"Find recent offers", prompt:"Given applications(id, status, applied_at), select the five newest rows with status 'Offer'.", hint:"Filter with WHERE, sort by applied_at and use LIMIT.", starter:"SELECT *\nFROM applications\n", solution:"SELECT *\nFROM applications\nWHERE status = 'Offer'\nORDER BY applied_at DESC\nLIMIT 5;" }
];

