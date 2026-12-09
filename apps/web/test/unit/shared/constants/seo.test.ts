import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  LANDING_TITLE,
  PUBLIC_PAGES,
  SITE_DESCRIPTION,
  SITE_NAME,
  absoluteUrl,
  buildTitle,
  faqJsonLd,
  llmsTxt,
  pageSeoForPath,
  siteOrigin,
} from '../../../../shared/constants/seo.ts';

describe('seo helpers', () => {
  it('builds titles with the site suffix', () => {
    assert.equal(buildTitle('How to play'), `How to play · ${SITE_NAME}`);
    assert.equal(buildTitle(SITE_NAME), SITE_NAME);
  });

  it('uses keyword-led landing seo', () => {
    const landing = pageSeoForPath('/');
    assert.equal(landing.title, LANDING_TITLE);
    assert.equal(landing.description, SITE_DESCRIPTION);
    assert.equal(landing.robots, 'index, follow');
  });

  it('resolves public page seo and private robots', () => {
    assert.equal(pageSeoForPath('/how-to-play').title, 'How to play');
    assert.equal(pageSeoForPath('/how-to-play').robots, 'index, follow');
    assert.equal(pageSeoForPath('/r/ABCD').robots, 'noindex, nofollow');
    assert.equal(pageSeoForPath('/dev/ui').robots, 'noindex, nofollow');
  });

  it('lists every public page once in PUBLIC_PAGES', () => {
    const paths = PUBLIC_PAGES.map((p) => p.path);
    assert.deepEqual(paths, ['/', '/how-to-play']);
  });

  it('builds absolute urls from the site origin', () => {
    const origin = siteOrigin();
    assert.equal(absoluteUrl('/'), origin);
    assert.equal(absoluteUrl('/how-to-play'), `${origin}/how-to-play`);
  });

  it('emits FAQPage JSON-LD with real answers', () => {
    const faq = faqJsonLd();
    assert.equal(faq['@type'], 'FAQPage');
    const entities = faq.mainEntity as unknown[];
    assert.ok(entities.length >= 4);
  });

  it('llms.txt names the product and private routes', () => {
    const text = llmsTxt();
    assert.match(text, /Secret Hitler/);
    assert.match(text, /\/r\/\*/);
    assert.match(text, /no ads/);
  });
});
