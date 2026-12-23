import { getCollection } from 'astro:content';

/** Published case studies in display order. `published: false` hides one everywhere. */
export async function getWork() {
  const work = await getCollection('work', ({ data }) => data.published);
  return work.sort((a, b) => a.data.order - b.data.order);
}
