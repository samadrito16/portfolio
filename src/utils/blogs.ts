import { getCollection, type CollectionEntry } from 'astro:content'
import { withBase } from './url'

export type Post = CollectionEntry<'blogs'>

export async function getPosts() {
  const posts = await getCollection('blogs', post => !post.data.draft || import.meta.env.DEV)
  return posts.sort((a, b) => b.data.date.getTime() - a.data.date.getTime() || a.id.localeCompare(b.id))
}

export function postUrl(post: Post) {
  return withBase(`/blogs/${post.id}/`)
}

const dateFormat = new Intl.DateTimeFormat('en-US', {
  month: 'short', day: 'numeric', year: 'numeric', timeZone: 'UTC',
})

export function postInfo(post: Post) {
  const words = post.body?.match(/\S+/g)?.length ?? 0
  return {
    date: dateFormat.format(post.data.date),
    minutes: Math.max(1, Math.ceil(words / 220)),
  }
}
