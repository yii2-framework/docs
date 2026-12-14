import type { GetStaticPaths } from "astro";
import { linkMap } from "../../../plugins/yii-links.mjs";
import { buildSymbolBuckets } from "../../../plugins/symbol-index.mjs";

export const prerender = true;

export const getStaticPaths = (() =>
  buildSymbolBuckets(linkMap()).map((symbols, bucket) => ({
    params: { bucket: String(bucket) },
    props: { symbols },
  }))
) satisfies GetStaticPaths;

export function GET({ props }: { props: { symbols: object } }) {
  return Response.json(props.symbols);
}
