/** Favoriten: gemerkte Artikel und Tore sowie favorisierte Profile an einem Ort. */
import { Bookmark, Star, BookOpen } from 'lucide-preact';
import { ARTICLE, CATS } from '../data/academy';
import { chartFor, setActive, useStore } from '../lib/store';
import { go } from '../lib/router';
import * as C from '../data/content.de';
import { Empty, Row, Section } from '../ui/kit';
import { Avatar } from '../ui/Avatar';
import { openArticle } from './More';

export function Favorites({ relevant }: { relevant: Set<string> }) {
  const favs = useStore((s) => s.favorites), profiles = useStore((s) => s.profiles);
  const arts = favs.map((id) => ARTICLE[id]).filter(Boolean);
  const favProfiles = profiles.filter((p) => p.favorite);
  if (!arts.length && !favProfiles.length) return (
    <div class="page"><Empty icon={<Bookmark />} title="Noch keine Favoriten"><p>Tippe bei einem Tor oder Artikel auf „Merken“ oder markiere ein Profil als Favorit – es erscheint dann hier.</p></Empty>
      <button class="btn block" type="button" onClick={() => go('akademie')}><BookOpen />Zur Akademie</button></div>
  );
  return (
    <div class="page">
      {favProfiles.length > 0 && <Section title="Profile">
        <div class="list">{favProfiles.map((p) => { const { chart } = chartFor(p); return <Row key={p.id} icon={<Avatar name={p.name} src={p.avatar} size={34} />} title={p.name || 'Ohne Namen'} sub={`${C.TYPES[chart.type].name} · ${chart.profile}`} onClick={() => { setActive(p.id); go('chart'); }} />; })}</div>
      </Section>}
      {arts.length > 0 && <Section title="Gemerkt">
        <div class="list">{arts.map((a) => <Row key={a.id} title={a.title} sub={`${CATS.find((c) => c[0] === a.cat)?.[1]} · ${a.sub}`}
          end={<Star size={16} fill="currentColor" style={{ color: 'var(--c-gold)' }} aria-label="gemerkt" />}
          onClick={() => openArticle(a.id, relevant)} />)}</div>
      </Section>}
    </div>
  );
}
