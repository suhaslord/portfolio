#!/usr/bin/env python3
"""Check generated routes, image files, anchors and the selected-work scope."""
from html.parser import HTMLParser
from pathlib import Path
from urllib.parse import unquote, urlsplit
import json

ROOT = Path(__file__).resolve().parents[1]
data = json.loads((ROOT / 'content/projects.json').read_text(encoding="utf-8"))
projects = data['projects']
sections = data['work_sections']
routes = ['index.html', 'work.html', 'about.html', 'contact.html', 'resume.html', '404.html'] + ['work/' + p['slug'] + '.html' for p in projects]


class Document(HTMLParser):
    def __init__(self, source):
        super().__init__()
        self.ids, self.links, self.images, self.h1 = [], [], [], 0
        self.feed(source)

    def handle_starttag(self, tag, attrs):
        a = dict(attrs)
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
case_slugs = [p['slug'] for p in projects]
listed_cases = [slug for section in sections for slug in section['cases']]
assert len(set(case_slugs)) == len(case_slugs), 'Duplicate project slug'
assert sorted(listed_cases) == sorted(case_slugs), 'Each project must be assigned to one Work category'
for section in sections:
    identifier = section['id']
    assert '#' + identifier in docs['work.html'].links, f'Missing category link for {identifier}'
    case_paths = ['work/' + slug + '.html' for slug in section['cases']]
    next_paths = ['../' + path for path in case_paths[1:]] + ['../work.html#' + identifier]
    for case_path, next_path in zip(case_paths, next_paths):
        assert docs['work.html'].links.count(case_path) == 1, f'Expected one listing for {case_path}'
        assert next_path in docs[case_path].links, f'Missing category navigation from {case_path}'
for project in projects:
    expected = f'work/{project["slug"]}.html'
    assert expected in docs['work.html'].links, f'Missing work listing for {expected}'
    assert '../' + project['image'] in docs[expected].images, f'Missing case image for {expected}'
    assert (project.get('thumbnail') or project['image']) in docs['work.html'].images, f'Missing preview for {expected}'
    assert f'https://suhas.select/{expected}' in docs[expected].images, f'Missing canonical URL for {expected}'
    assert '#results' not in docs[expected].links or 'results' in docs[expected].ids
print(f'Checked {len(routes)} pages: links, anchors, images, headings and showcase scope passed.')
