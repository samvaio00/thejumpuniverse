import { expect, test } from 'vitest';
import catalog from '../../config/articles.json';
import { scenes } from '../gravity/scenes';

test('the published catalog has unique routes, ten scenes and bounded parameters', () => {
  expect(new Set(catalog.articles.map(article => article.slug)).size).toBe(catalog.articles.length);
  expect(catalog.articles.some(article => article.slug === catalog.featured)).toBe(true);
  for (const article of catalog.articles) {
    expect(article.slug).toMatch(/^[a-z][a-z0-9-]*$/);
    expect(new Set(article.sceneIds).size).toBe(10);
    expect(article.parameter.min).toBeLessThan(article.parameter.normal);
    expect(article.parameter.normal).toBeLessThan(article.parameter.max);
    expect(article.modified >= article.published).toBe(true);
    expect(article.assets.every(asset => !asset.startsWith('/') && !asset.includes('..'))).toBe(true);
    expect(article.assets).toContain(article.image.slice(1));
  }
  expect(new Set(catalog.articles.find(article => article.slug === 'gravity')!.sceneIds)).toEqual(new Set(scenes.map(scene => scene.id)));
});
