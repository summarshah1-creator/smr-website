# Nasons Farm Fresh decks (private, not deployed)

Saved copies of the two Claude Slides decks for Nasons (17 Dec 2026). The live, editable decks are the Claude artifacts:

- 2027 relaunch marketing plan: https://claude.ai/artifact/3jLMKFZo7P7Fp6iTC8kYVD (slug 161b70d0-36c3-4a71-a973-7edbcc74efc8), 59 slides
- Online presence audit: https://claude.ai/artifact/7JtD6QEo59ENn2qiyuu3vB (slug 331608cf-217c-412b-a8fb-f3ecb6337ff4), 22 slides

`project/` in each folder = the deck files as in the artifact (deck.json, deck.css, slides/*.html). Images are artifact uploads (/_blob/<id>), so they only show inside the artifact. Download as PowerPoint or PDF from the artifact (Share > Export).

Audit: build2.py (+ head.py) regenerates the slides; ann.py makes the annotated screenshots in shots/ (personal details blurred). Lives under .github/ so it is never deployed.
