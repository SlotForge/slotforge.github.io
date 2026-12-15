// llms.txt for AI agents and assistants (https://llmstxt.org): a Markdown index of the site at /llms.txt,
// one Markdown page per app next to its web page (/timing/index.md …) and everything in one file at /llms-full.txt.
// Built from the same content the web pages use, so it never says more, or less, than the site.

const plain = html => html.replace(/<\/?strong>/g, '**').replace(/<\/?code>/g, '`').replace(/<[^>]+>/g, '').replace(/&amp;/g, '&');
const mb = bytes => `${Math.round(bytes / 1048576)} MB`;

export function llmsFiles(s) {
 const {SITE, ORDER, GROUPS, apps, releases, galleries, caption, img, slug, repo, fmt} = s;
 const page = n => `${SITE}${slug(n)}/`;
 const md = n => `${page(n)}index.md`;

 function appMarkdown(n) {
  const app = apps[n], r = releases.apps[n], d = s.appDetails[n], share = s.sharing[n], out = [];
  out.push(`# SlotForge ${n}`, '', `> ${app.summary}`, '');
  out.push(
   `- Category: ${s.groupOf(n).label}`,
   `- Latest version: ${r.pending ? 'first release coming soon' : `${r.tag}, released ${fmt(r.publishedAt)}`}`,
   '- Price: free, with every feature. No account, no ads.',
   '- Runs on: Windows, macOS and Linux',
   `- Web page: ${page(n)}`,
   ...(n === 'Circuit' ? [`- Also runs in your browser, without installing: ${SITE}circuit/online/`] : []),
   `- Source code and user guide: ${repo(n)}`,
   `- Release notes and all files: ${r.url}`,
   `- Report a problem: ${repo(n)}/issues`, '');
  out.push('## Highlights', '', ...app.features.map(([h, t], i) => `- **${h}** (${app.highlightLabels[i].toLowerCase()}): ${t}`), '');
  out.push('## Getting started', '', d.first, '');
  out.push('## Features', '');
  s.featureGroups[n].forEach(([heading, items], i) => {
   out.push(`### ${heading}`, '');
   if (s.featurePresentation[n]?.[i]?.intro) out.push(s.featurePresentation[n][i].intro, '');
   out.push(...items.map(([t, x]) => `- **${t}**: ${x}`), '');
  });
  if (d.featureNote) out.push(`Note: ${d.featureNote}`, '');
  if (n === 'Timing' || n === 'Grid') {
   out.push('## Race systems', '', 'Add strategy, changing conditions and new ways to compete. Choose what suits your race night.', '');
   out.push(...s.raceSystems(n).map(x => `- **${x.title}**: ${x.text}`), '', s.raceSystemsNote(n), '');
  }
  if (n === 'Timing') {
   out.push('## Timing hardware', '', 'SlotForge Timing works with an Arduino Mega 2560, or an Uno or Nano for smaller setups. One board runs the whole race:', '');
   out.push(...s.hardware.map(([h, t]) => `- **${h}**: ${t}`), '');
   out.push(`The Wiring Designer (${SITE}timing/wiring/) gives the wiring diagram, every pin and the parts to buy for your lanes, board and extras, wired the way SlotForge Timing expects.`, '');
  }
  out.push('## Sharing', '', `${share.title} ${share.text}`, '', `What you can share: ${share.formats.join(', ')}.`, '');
  out.push(...share.steps.map(([h, t], i) => `${i + 1}. **${h}**: ${t}`), '');
  if (share.note) out.push(share.note, '');
  if (s.libraryKinds[n]) out.push(`Share ${s.libraryKinds[n]} with every racer, or download other racers' ones, in the SlotForge community library: ${SITE}library/`, '');
  if (n === 'Paddock') {
   const lists = s.partsLists();
   out.push('## Free parts lists', '', `${lists.intro} Import a list in Paddock once and pick parts from it instead of typing every one in.`, '');
   out.push(...lists.rows.map(x => `- [${x.brand}](${x.url}): ${x.count} parts and supplies`), '');
  }
  out.push('## Screenshots', '', 'Each screenshot comes in a light and a dark version.', '');
  out.push(...galleries[n].map(pic => {const c = caption(n, pic.label); return `- [${pic.label}](${SITE}${img(n, pic.dark || pic.file, '')})${c ? `: ${c}` : ''}`;}), '');
  out.push('## Download', '');
  const files = r.assets.filter(a => s.platformOf(a.name));
  if (!files.length) out.push(`${n}'s first release is on its way. When it's out, the files appear on the release page: ${r.url}`, '');
  else {
   out.push(`Version ${r.tag}, released ${fmt(r.publishedAt)}. The files come straight from the official GitHub release; no account or sign-up.`, '');
   for (const os of ['Windows', 'macOS', 'Linux']) {
    const mine = files.filter(a => s.platformOf(a.name) === os);
    out.push(`### ${os}`, '');
    if (!mine.length) {out.push(`The ${os} files for ${r.tag} aren't ready yet. Check the release page: ${r.url}`, ''); continue;}
    out.push(s.installHelp(n, os), '', ...mine.map(a => `- [${s.assetLabel(a.name)}](${a.url}): \`${a.name}\`, ${mb(a.size)}`), '', `First launch: ${plain(s.firstLaunch(os))}`, '');
   }
  }
  out.push('## Help', '',
   `- **Where are my files saved?** ${d.storage}`,
   '- **How do I update the app?** Back up your data, close the app and install the new version over the old one. Read the release notes before you replace an installation.',
   `- **Where can I get help or report a problem?** Read the ${n} guide (${repo(n)}#readme), or report an issue on GitHub (${repo(n)}/issues) with your operating system, app version and the steps that caused it.`, '');
  return out.join('\n');
 }

 const intro = [
  '# SlotForge', '',
  `> ${s.description}`, '',
  'SlotForge is a collection of ten free desktop apps for the slotcar hobby, made by a slotcar racer. Every app is free with every feature: no account, no sign-up and no ads. They run on Windows, macOS and Linux, and their source code is on GitHub. Downloads come straight from each app\'s official GitHub release.', '',
  'Timing races analogue tracks and Grid races digital ones; both share one car library with Paddock, the collection manager. The other apps design the track, 3D print track, bodies and chassis, analyse setups and paint the cars. Each app page below has the full feature list, getting started, downloads and help.', ''
 ];
 const appLinks = GROUPS.flatMap(g => [`### ${g.label}`, '', `${g.line}`, '', ...g.apps.map(n => `- [SlotForge ${n}](${md(n)}): ${apps[n].summary} Web page: ${page(n)}`), '']);
 const tools = [
  '## On the website', '',
  `- [Wiring Designer](${SITE}timing/wiring/): ${s.pages.wiring}`,
  `- [Circuit in your browser](${SITE}circuit/online/): ${s.pages.online}`,
  `- [Community library](${SITE}library/): ${s.pages.library}`, ''
 ];
 const optional = ['## Optional', '', `- [Everything in one file](${SITE}llms-full.txt): this index followed by every app page in full`, `- [About SlotForge](${SITE}about/): the story behind the apps, credits and how to get in touch`, `- [Homepage](${SITE})`, ''];

 const files = {'llms.txt': [...intro, '## Apps', '', ...appLinks, ...tools, ...optional].join('\n')};
 for (const n of ORDER) files[`${slug(n)}/index.md`] = appMarkdown(n);
 files['llms-full.txt'] = [...intro, ...tools, ...ORDER.map(n => appMarkdown(n).replace(/^(#+) /gm, '#$1 '))].join('\n');
 return files;
}
