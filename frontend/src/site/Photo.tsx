// A site photo: browsers that read WebP get the smaller copy made next to each bundled PNG
// (public/images/**.webp, about half the size); everything else, and admin uploads, use the original.
import type { ImgHTMLAttributes } from 'react'

const toWebp = (src?: string) =>
  src && src.startsWith('/images/') && !src.startsWith('/images/uploads/') && src.endsWith('.png') ? src.replace(/\.png$/, '.webp') : null

export function Photo(props: ImgHTMLAttributes<HTMLImageElement>) {
  const webp = toWebp(props.src)
  const webpSet = props.srcSet ? props.srcSet.replace(/\.png(\s|,|$)/g, '.webp$1') : null
  if (!webp) return <img {...props} />
  return (
    <picture>
      <source type="image/webp" srcSet={webpSet ?? webp} sizes={props.sizes} />
      <img {...props} />
    </picture>
  )
}
