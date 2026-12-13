---
name: dsa-new-post
description: >-
  Create a new data-structures or algorithms blog post from the Find Missing
  Positive template. Use when the user wants a new DSA post, a new LeetCode
  write-up, or a new problem page on the home page.
---

# New DSA post

Create `app/blog/posts/<slug>.mdx`. The home page lists every `.mdx` file in that directory. Do not put the post in `app/additional-blog/`.

Copy the section skeleton from `app/blog/posts/find-missing-positive.mdx`. Leave Basic Intuition, Brute Force, Key Observations, and Optimized Approach empty. Do not write a solution.

## Ask first

Do not create the file until both answers are known. If the invoking message already gives them, use those values.

Ask for:

1. The problem name.
2. The publish date.

Store the date as `YYYY-MM-DD`. If the date is ambiguous, ask again.

Slug the name into the filename: lowercase, words separated by hyphens. If `app/blog/posts/<slug>.mdx` already exists, stop and say so. Do not overwrite it.

Title line: `Data Structures & Algorithms: <Problem Name>`.

## Look up LeetCode

Search for the official problem, then fetch it. A search hit is not enough.

1. Search the web for the LeetCode problem URL (`leetcode.com/problems/<title-slug>`). The slug is often not a direct kebab-case of the user's name.
2. POST `https://leetcode.com/graphql` with `Content-Type: application/json`:

```json
{
  "query": "query questionData($titleSlug: String!) { question(titleSlug: $titleSlug) { questionId title titleSlug content } }",
  "variables": { "titleSlug": "<title-slug>" }
}
```

The problem is found only when `question` is non-null and `content` is non-empty. Otherwise it is not found. Do not invent a statement or an example.

From `content`, keep the problem statement (the short requirement, not the constraints or follow-ups) and one official example (input and output).

## If it is found

Show the LeetCode title, the problem URL, the statement you would write, and the example you would draw. Ask the user to confirm before writing them into the post.

On yes:

- Put the statement in one paragraph under the frontmatter.
- Draw the example with the `dsa-example-svg` skill. Read that skill and follow it. Save `public/<slug>.svg` and embed it with the card markup from Find Missing Positive.
- Link the problem as `[Leetcode <questionId>](https://leetcode.com/problems/<titleSlug>/description/)`.
- Then the unchanged empty sections.

On no, write the empty post below and say the statement and example were left out.

## If it is not found

Write the empty post immediately. No statement, no SVG, no LeetCode link, no example. Tell the user the problem was not found.

```mdx
---
title: 'Data Structures & Algorithms: <Problem Name>'
publishedAt: 'YYYY-MM-DD'
---

---

### Basic Intuition

---

### Brute Force Approach

#### Implementation

#### Time Complexity

---

### Key Observations

---

### Optimized Approach

#### Implementation

#### Time Complexity

#### Space Complexity

---
```
