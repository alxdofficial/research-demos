# Research demos

One page that leads to all demos: https://alxdofficial.github.io/research-demos/

- `demos.json` is the list the page reads. One entry per demo: `project`, `date`, `title`, `what` (what it is), `contains` (not shown on the page), `url`.
- Everything here is generated from a private source folder. Do not edit it here: the next publish replaces it.

In the source folder:

Keep pages bare: the visuals and the controls, no result tables or explanations. Credits go on a credits page.

- **Add**: one entry in `hub/demos.json`, plus the page itself. A demo above about 200 MB gets its own repository and is only linked.
- **Update**: change the page and the entry's `date`. Show only the newest version.
- **Retire**: remove the entry and its page.
- **Publish**: one command, written at the top of `public.py`.

Every page asks search engines not to list it. Do not add a robots.txt that blocks them: they would then never read that request.

Robot recordings: [RH20T](https://rh20t.github.io/) (Fang et al.). Credits and licences are on each page. Videos on the related-work page belong to their authors and load from their own sites.
