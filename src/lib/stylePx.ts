/**
 * Preact 11 hängt bei numerischen Inline-Styles kein „px“ mehr an (style={{ marginTop: 14 }} wäre wirkungslos).
 * Dieser Hook stellt das gewohnte Verhalten für alle Elemente wieder her – einheitenlose Eigenschaften bleiben unverändert.
 */
import { options, type VNode } from 'preact';

const UNITLESS = /^(opacity|zIndex|flex|flexGrow|flexShrink|fontWeight|lineHeight|order|zoom|animationIterationCount|gridRow|gridColumn|gridRowStart|gridRowEnd|gridColumnStart|gridColumnEnd|aspectRatio|scale|tabSize|widows|orphans|fillOpacity|strokeOpacity|strokeWidth|stopOpacity|floodOpacity|strokeMiterlimit|strokeDashoffset|columnCount|lineClamp|WebkitLineClamp|fontSizeAdjust|boxFlex|initialLetter)$/;
export function pxValue(key: string, v: unknown) { return typeof v === 'number' && v !== 0 && !UNITLESS.test(key) && key[0] !== '-' ? v + 'px' : v; }

const prev = options.vnode;
options.vnode = (vnode: VNode<any>) => {
  const s = typeof vnode.type === 'string' ? vnode.props?.style : null;
  if (s && typeof s === 'object') {
    let copy: Record<string, unknown> | null = null; // Original nicht verändern (geteilte Konstanten)
    for (const k in s) { const v = pxValue(k, s[k]); if (v !== s[k]) (copy ||= { ...s })[k] = v; }
    if (copy) vnode.props.style = copy;
  }
  prev?.(vnode);
};
