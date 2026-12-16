import { tr, locale } from '@/lib/i18n';
/**
 * A collectible card: the face of a badge (see lib/badges.ts), drawn at any width with a 5:7 shape.
 * Wide cards (detail, share image) show everything; narrow ones (grids, rows) keep the art, title and rarity.
 */
import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { useEffect } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import Animated, { Easing, useReducedMotion, useAnimatedStyle, useSharedValue, withDelay, withRepeat, withTiming } from 'react-native-reanimated';

import { Icon, ProgressBar, T } from '@/components/ui';
import { Colors, Fonts } from '@/constants/theme';
import { localizedFace, cardNumber, progressLabel, RARITIES, type Card, type CardFace, type Family } from '@/lib/badges';
import { cardArt } from '@/lib/card-art';
import { imageUrl } from '@/lib/tmdb';

export const cardRadius = (width: number) => width * 0.045;
const frameWidth = (scale: number) => Math.max(1.65, 3.5 * scale);
export const CARD_RATIO = 1.4;

export const familyLabel = (family: Family) => {
  const labels = {
    'time-tv': 'Time on shows', 'time-movie': 'Time on movies', streak: 'Streak', episodes: 'Episodes',
    movies: 'Movies', finished: 'Shows finished', rated: 'Critic', list: 'List completed',
  } as const;
  return tr(labels[family]);
};

function formatEarned(ms: number) {
  return new Date(ms).toLocaleDateString(locale(), { day: 'numeric', month: 'short', year: 'numeric' }).toUpperCase();
}

export function BadgeCard({
  face: rawFace,
  width,
  earnedAt,
  owner,
  locked,
  progress,
  shine = true,
}: {
  face: CardFace;
  width: number;
  earnedAt?: number | null;
  /** Username printed on the card, like a signature. */
  owner?: string | null;
  locked?: boolean;
  /** For a locked card: how far along (0 to 1) and in what words. */
  progress?: { value: number; label: string };
  shine?: boolean;
}) {
  const s = width / 300;
  const height = Math.round(width * CARD_RATIO);
  const compact = width < 190;
  const face = localizedFace(rawFace);
  const rarity = RARITIES[face.rarity];
  const art = cardArt[face.id];
  const title = art ? tr(art.name) : face.title;
  const milestone = art ? face.title : `${face.big} ${face.unit}`;
  const ink = locked ? Colors.textSecondary : Colors.text;
  const accent = locked ? Colors.textSecondary : rarity.color;
  const reduced = useReducedMotion();
  const summary = tr("{0}, {1} card{2}", title, rarity.label, locked ? tr(", locked") : '');
  const radius = cardRadius(width);

  return (
    <View
      accessible accessibilityRole="image"
      accessibilityLabel={[summary, milestone, progress?.label].filter(Boolean).join('. ')}
      style={[styles.shell, {
        width, height, borderRadius: radius, borderColor: locked ? Colors.textMuted : Colors.text,
        borderWidth: frameWidth(s), backgroundColor: locked ? Colors.surfaceRaised : rarity.paper,
        paddingHorizontal: 14 * s,
      }]}>
      <View style={[styles.row, { height: 48 * s, paddingHorizontal: 4 * s }]}>
        <T allowFontScaling={false} style={[styles.bold, { color: ink, fontSize: (compact ? 21 : 18) * s, letterSpacing: -0.8 * s }]}>PlotPup</T>
        <T allowFontScaling={false} style={[styles.bold, { color: accent, fontSize: (compact ? 19 : 13) * s }]}>
          {cardNumber(face.number).replace('No. ', '#')}
        </T>
      </View>
      <View style={[styles.art, { height: 178 * s, borderRadius: 6 * s, borderWidth: Math.max(1, 2 * s), borderColor: locked ? Colors.border : ink }]}>
        <View style={[StyleSheet.absoluteFill, { opacity: locked ? 0.6 : 1 }]}>
          {art ? <Image source={art.image} style={StyleSheet.absoluteFill} contentFit="cover" /> : <ListArt face={rawFace} s={s} />}
        </View>
        {locked && (
          <View style={[styles.lock, { top: 7 * s, right: 7 * s, width: 43 * s, height: 43 * s }]}>
            <Icon name="lock" size={23 * s} color={Colors.surface} />
          </View>
        )}
      </View>
      <View style={styles.copy}>
        <T allowFontScaling={false} adjustsFontSizeToFit minimumFontScale={0.65} numberOfLines={2}
          style={[styles.bold, { color: ink, fontSize: (compact ? 31 : 26) * s, lineHeight: (compact ? 33 : 29) * s, letterSpacing: -0.8 * s }]}>
          {title}
        </T>
        <T allowFontScaling={false} adjustsFontSizeToFit numberOfLines={compact ? 2 : 1}
          style={[styles.bold, { color: accent, fontSize: (compact ? 22 : 16) * s, lineHeight: (compact ? 26 : 21) * s, marginTop: 4 * s }]}>
          {milestone}
        </T>
        {!compact && (
          <T allowFontScaling={false} adjustsFontSizeToFit numberOfLines={2}
            style={{ textAlign: 'center', color: Colors.textSecondary, fontSize: 13 * s, lineHeight: 16 * s, marginTop: 5 * s }}>
            {locked && progress ? progress.label : face.description}
          </T>
        )}
      </View>
      {locked && progress ? (
        <ProgressBar value={progress.value} style={{ height: Math.max(3, 7 * s), backgroundColor: Colors.border }} />
      ) : <View style={{ backgroundColor: accent, opacity: 0.25, height: Math.max(1, s) }} />}
      <View style={[styles.row, { height: (compact ? 48 : 46) * s, gap: 5 * s, paddingHorizontal: 3 * s }]}>
        <T allowFontScaling={false} numberOfLines={1} adjustsFontSizeToFit
          style={[styles.bold, { color: accent, flexShrink: 1, fontSize: (compact ? 21 : 13) * s }]}>
          {'★'.repeat(rarity.stars)} {rarity.label}
        </T>
        {!compact && (
          <View style={{ flexShrink: 1, alignItems: 'flex-end' }}>
            {[owner ? '@' + owner : '', earnedAt ? formatEarned(earnedAt) : '', locked ? tr('Locked') : ''].filter(Boolean).map(line => (
              <T key={line} numberOfLines={1} allowFontScaling={false} adjustsFontSizeToFit
                style={{ color: ink, fontFamily: Fonts.semibold, fontSize: 11 * s, lineHeight: 15 * s }}>{line}</T>
            ))}
          </View>
        )}
      </View>
      {shine && !reduced && !locked && !compact && rarity.stars >= 3 && <Sheen width={width} height={height} />}
    </View>
  );
}

// Keep the artwork tied to the list, even if a remote portrait or poster is unavailable.
function ListArt({ face, s }: { face: CardFace; s: number }) {
  const portrait = imageUrl(face.image, 'w500');
  const posters = (face.posters ?? []).filter(Boolean).slice(0, 3);
  const palette = ['#FFC783', '#ADE7D3', '#D6C6FC', '#FFB7A8', '#B4E2FA'];
  const seed = Array.from(face.id).reduce((n, ch) => (n * 31 + ch.charCodeAt(0)) >>> 0, 0);
  const color = palette[seed % palette.length];
  const pictures = portrait ? [portrait] : posters.length ? posters.map(path => imageUrl(path, 'w342')) : [undefined];
  const initials = face.title.replace(/^(Fan of |Completed )/, '').split(/\s+/).slice(0, 2).map(word => word[0]).join('');
  return (
    <View style={[styles.center, StyleSheet.absoluteFill, { backgroundColor: color }]}>
      <LinearGradient colors={['#FFFFFF80', '#FFFFFF00']} style={StyleSheet.absoluteFill} />
      {/* A ticket pattern derived from the list ID stays visible when artwork is shared across lists. */}
      <View style={[styles.row, { position: 'absolute', left: 0, right: 0, opacity: 0.46 }]}>
        {Array.from({ length: 16 }, (_, i) => (
          <View key={i} style={{ width: 10 * s, height: (40 + ((seed >>> (i * 2)) & 3) * 32) * s,
            borderRadius: 9 * s, backgroundColor: Colors.surface }} />
        ))}
      </View>
      {pictures.map((uri, i) => {
        const offset = i - (pictures.length - 1) / 2;
        return (
          <View key={i} style={[styles.poster, {
            width: 105 * s, height: 155 * s, borderWidth: Math.max(1, 4 * s), borderRadius: 9 * s,
            zIndex: i === 1 ? 2 : 1,
            transform: [{ translateX: offset * 66 * s }, { translateY: Math.abs(offset) * 11 * s }, { rotate: `${offset * 12 - 3}deg` }],
          }]}>
            <T allowFontScaling={false} numberOfLines={1} adjustsFontSizeToFit style={[styles.bold, { fontSize: 48 * s, color }]}>{initials}</T>
            {uri && <Image source={{ uri }} style={StyleSheet.absoluteFill} contentFit="cover" contentPosition="top" />}
          </View>
        );
      })}
      <Image source={require('../../assets/plotpup/puppy.png')} style={{ position: 'absolute', width: 84 * s, height: 69 * s, bottom: -6 * s, right: 5 * s, zIndex: 3 }} />
    </View>
  );
}

export function CardThumbnail({ card, width, onPress }: { card: Card; width: number; onPress: () => void }) {
  const locked = card.earnedAt === null;
  const progress = locked ? { value: card.value / Math.max(1, card.target), label: progressLabel(card) } : undefined;
  return (
    <Pressable onPress={onPress} accessibilityRole="button"
      style={({ pressed }) => [{ width, gap: 4 }, pressed && { opacity: 0.8, transform: [{ scale: 0.96 }] }]}>
      <BadgeCard face={card} width={width} earnedAt={card.earnedAt} locked={locked} progress={progress} shine={false} />
      {progress && (
        <T variant="caption" numberOfLines={2} style={{ fontSize: 11, textAlign: 'center' }}>
          {progress.label.replace(tr('Best run: '), '')}
        </T>
      )}
    </Pressable>
  );
}

/** A band of light that sweeps across rare cards every few seconds. */
function Sheen({ width, height }: { width: number; height: number }) {
  const x = useSharedValue(-1);
  useEffect(() => {
    x.value = withRepeat(withDelay(1800, withTiming(1, { duration: 1400, easing: Easing.inOut(Easing.quad) })), -1, false);
  }, [x]);
  const band = width * 0.55;
  const style = useAnimatedStyle(() => ({
    transform: [{ translateX: x.value * (width + band) }, { rotate: '20deg' }],
  }));
  return (
    <Animated.View pointerEvents="none" style={[{ position: 'absolute', top: -height * 0.25, left: -band / 2, width: band, height: height * 1.5 }, style]}>
      <LinearGradient
        colors={['rgba(255,255,255,0)', 'rgba(255,255,255,0.16)', 'rgba(255,255,255,0)']}
        start={{ x: 0, y: 0.5 }}
        end={{ x: 1, y: 0.5 }}
        style={StyleSheet.absoluteFill}
      />
    </Animated.View>
  );
}

/** The reverse is visible during the first unlock. */
export function CardBack({ width }: { width: number }) {
  const s = width / 300;
  return (
    <View style={[styles.shell, { width, height: Math.round(width * CARD_RATIO), borderRadius: cardRadius(width),
      borderWidth: frameWidth(s), borderColor: Colors.text, backgroundColor: Colors.caramel, padding: 11 * s }]}>
      <View style={[styles.center, { flex: 1, borderWidth: 2 * s, borderColor: Colors.text, borderRadius: 6 * s, overflow: 'hidden' }]}>
        <LinearGradient colors={[Colors.accentSoft, Colors.caramel, Colors.orange]} style={StyleSheet.absoluteFill} />
        {[-1, 1].map(side => (
          <T key={side} allowFontScaling={false} style={[styles.bold, { position: 'absolute', fontSize: 22 * s, color: Colors.text,
            transform: [{ translateY: side * 160 * s }] }]}>✦  ★  ✦</T>
        ))}
        <Image source={require('../../assets/plotpup/puppy.png')} style={{ width: 178 * s, height: 146 * s }} />
        <T allowFontScaling={false} style={[styles.bold, { fontSize: 45 * s, letterSpacing: -2 * s }]}>PlotPup</T>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  shell: { overflow: 'hidden' },
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  bold: { fontFamily: Fonts.display, textAlign: 'center' },
  art: { overflow: 'hidden', backgroundColor: Colors.background },
  lock: { position: 'absolute', borderRadius: 99, alignItems: 'center', justifyContent: 'center', backgroundColor: Colors.text },
  copy: { flex: 1, justifyContent: 'center' },
  center: { alignItems: 'center', justifyContent: 'center' },
  poster: { position: 'absolute', overflow: 'hidden', borderColor: Colors.surface, backgroundColor: Colors.text, alignItems: 'center', justifyContent: 'center' },
});
