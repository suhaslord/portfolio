#!/usr/bin/env python3
"""Check generated routes, image files, anchors and the selected-work scope."""
from html.parser import HTMLParser
from pathlib import Path
from urllib.parse import unquote, urlsplit
import json

from site_parts import WORK_FILTERS

ROOT = Path(__file__).resolve().parents[1]
projects = json.loads((ROOT / 'content/projects.json').read_text(encoding="utf-8"))['projects']
routes = ['index.html', 'work.html', 'about.html', 'contact.html', 'resume.html', '404.html'] + ['work/' + p['slug'] + '.html' for p in projects]


class Document(HTMLParser):
    def __init__(self, source):
        super().__init__()
        self.ids, self.links, self.images, self.h1 = [], [], [], 0
        self.filters, self.groups = [], []
        self.feed(source)

    def handle_starttag(self, tag, attrs):
        a = dict(attrs)
        if 'data-work-filter' in a:
            self.filters.append(a['data-work-filter'])
        if 'data-groups' in a:
            self.groups.append(a['data-groups'])
        if 'id' in a:
            self.ids.append(a['id'])
        if tag == 'a' and a.get('href'):
            self.links.append(a['href'])
        if tag in ['img', 'script', 'link']:
            if tag == 'img':
                assert 'alt' in a, 'Missing image alt text'
            ref = a.get('src') or a.get('data-src') or (a.get('href') if tag == 'link' else None)
            if ref:
                self.images.append(ref)
        if tag == 'h1':
            self.h1 += 1


docs = {r: Document((ROOT / r).read_text(encoding="utf-8")) for r in routes}
for route, doc in docs.items():
    assert len(doc.ids) == len(set(doc.ids)), f'{route}: duplicate IDs'
    assert doc.h1 == 1, f'{route}: expected one h1'
    for ref in doc.links + doc.images:
        url = urlsplit(ref)
        if url.scheme or url.netloc:
            continue
        if url.path.startswith('/portfolio/'):
            dest = ROOT / url.path.removeprefix('/portfolio/')
        else:
            dest = (ROOT / route).parent / unquote(url.path) if url.path else ROOT / route
        if dest.is_dir():
            dest = dest / 'index.html'
        assert dest.is_file(), f'{route}: missing {ref}'
        if url.fragment and dest.suffix == '.html':
            target = dest.resolve().relative_to(ROOT.resolve()).as_posix()
            parsed = docs.get(target) or Document(dest.read_text(encoding="utf-8"))
            assert url.fragment in parsed.ids, f'{route}: missing anchor {ref}'
for route in ['index.html', 'resume.html']:
    s = (ROOT / route).read_text(encoding="utf-8").lower()
    for banned in ['abstainbench', 'echo / field', 'citizen astronomy', 'voyagercanvas', 'project-wall']:
        assert banned not in s, f'{route}: removed showcase item {banned}'
filters = [key for key, name in WORK_FILTERS]
assert docs['work.html'].filters == filters, 'Work category buttons are missing or out of order'
groups = [p['group'] for p in projects]
assert set(groups) == set(filters) - {'all'}, 'Every case must belong to a Work category'
assert docs['work.html'].groups == groups, 'Work rows must use the matching category'
assert len({p['slug'] for p in projects}) == len(projects)
for project in projects:
    expected = f'work/{project["slug"]}.html'
    assert expected in docs['work.html'].links, f'Missing work listing for {expected}'
    assert '../' + project['image'] in docs[expected].images, f'Missing case image for {expected}'
    assert (project.get('thumbnail') or project['image']) in docs['work.html'].images, f'Missing preview for {expected}'
    assert f'https://suhas.select/{expected}' in docs[expected].images, f'Missing canonical URL for {expected}'
    assert '#results' not in docs[expected].links or 'results' in docs[expected].ids
print(f'Checked {len(routes)} pages: links, anchors, images, headings and showcase scope passed.')
