import React, { useEffect, useRef } from 'react';
import { View, Text, StyleSheet, Animated } from 'react-native';
import Svg, { Circle, Text as SvgText, G, Line } from 'react-native-svg';
import { colors, scoreToLevel, getRiskColor } from '../theme/colors';

interface Props {
  score: number;
  size?: number;
}

const AnimatedCircle = Animated.createAnimatedComponent(Circle);

export default function RiskGauge({ score, size = 220 }: Props) {
  const cx = size / 2;
  const cy = size / 2;
  const R = size * 0.38;
  const strokeWidth = size * 0.075;
  const circumference = 2 * Math.PI * R;
  const gaugeArc = (270 / 360) * circumference;
  const gapArc = circumference - gaugeArc;

  const animatedScore = useRef(new Animated.Value(0)).current;
  const animatedOpacity = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.parallel([
      Animated.timing(animatedScore, {
        toValue: score,
        duration: 1200,
        useNativeDriver: false,
      }),
      Animated.timing(animatedOpacity, {
        toValue: 1,
        duration: 600,
        useNativeDriver: false,
      }),
    ]).start();
  }, [score]);

  const level = scoreToLevel(score);
  const arcColor = getRiskColor(level);

  // strokeDashoffset animasyonu: 0 iken dolu, gaugeArc iken boş
  const dashOffset = animatedScore.interpolate({
    inputRange: [0, 100],
    outputRange: [gaugeArc, 0],
    extrapolate: 'clamp',
  });

  // Derece dönüşümü: 135° rotasyon ile 7 o'clock'tan başlar
  const rotation = 135;

  const levelLabel = level === 'low' ? 'DÜŞÜK' : level === 'medium' ? 'ORTA' : 'YÜKSEK';
  const levelColor = arcColor;

  // Küçük tik işaretleri (gösterge amaçlı)
  const ticks = [];
  for (let i = 0; i <= 10; i++) {
    const angle = rotation + (i / 10) * 270;
    const rad = ((angle - 90) * Math.PI) / 180;
    const inner = R - strokeWidth / 2 - 4;
    const outer = R - strokeWidth / 2 - (i % 5 === 0 ? 12 : 7);
    const x1 = cx + inner * Math.cos(rad);
    const y1 = cy + inner * Math.sin(rad);
    const x2 = cx + outer * Math.cos(rad);
    const y2 = cy + outer * Math.sin(rad);
    ticks.push(
      <Line
        key={i}
        x1={x1} y1={y1} x2={x2} y2={y2}
        stroke={i % 5 === 0 ? colors.textSecondary : colors.border}
        strokeWidth={i % 5 === 0 ? 2 : 1}
        strokeLinecap="round"
      />
    );
  }

  return (
    <Animated.View style={[styles.container, { width: size, height: size, opacity: animatedOpacity }]}>
      {/* Dış parlama efekti */}
      <View style={[styles.glow, { width: size * 0.82, height: size * 0.82, borderRadius: size * 0.41, backgroundColor: arcColor + '18', top: size * 0.09, left: size * 0.09 }]} />

      <Svg width={size} height={size}>
        <G>
          {/* Arkaplan tik işaretleri */}
          {ticks}

          {/* Arkaplan yayı */}
          <Circle
            cx={cx}
            cy={cy}
            r={R}
            fill="none"
            stroke={colors.gaugeTrack}
            strokeWidth={strokeWidth}
            strokeDasharray={`${gaugeArc} ${gapArc}`}
            strokeDashoffset={0}
            strokeLinecap="round"
            transform={`rotate(${rotation} ${cx} ${cy})`}
          />

          {/* Renkli dolgu yayı */}
          <AnimatedCircle
            cx={cx}
            cy={cy}
            r={R}
            fill="none"
            stroke={arcColor}
            strokeWidth={strokeWidth - 2}
            strokeDasharray={`${gaugeArc} ${gapArc}`}
            strokeDashoffset={dashOffset}
            strokeLinecap="round"
            transform={`rotate(${rotation} ${cx} ${cy})`}
          />

          {/* İç daire gölge efekti */}
          <Circle cx={cx} cy={cy} r={R - strokeWidth / 2 - 2} fill={colors.bg} />

          {/* Risk skoru */}
          <SvgText
            x={cx}
            y={cy - 12}
            textAnchor="middle"
            fill={colors.text}
            fontSize={size * 0.2}
            fontWeight="800"
          >
            {score}
          </SvgText>

          {/* "Risk Skoru" etiketi */}
          <SvgText
            x={cx}
            y={cy + 14}
            textAnchor="middle"
            fill={colors.textSecondary}
            fontSize={size * 0.065}
            fontWeight="500"
          >
            Risk Skoru
          </SvgText>

          {/* Risk seviyesi etiketi */}
          <SvgText
            x={cx}
            y={cy + size * 0.15}
            textAnchor="middle"
            fill={levelColor}
            fontSize={size * 0.075}
            fontWeight="800"
            letterSpacing={2}
          >
            {levelLabel}
          </SvgText>
        </G>
      </Svg>

      {/* Alt etiketler */}
      <View style={styles.labels}>
        <Text style={styles.labelText}>0</Text>
        <Text style={styles.labelText}>100</Text>
      </View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  glow: {
    position: 'absolute',
  },
  labels: {
    position: 'absolute',
    bottom: 16,
    left: 0,
    right: 0,
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingHorizontal: 22,
  },
  labelText: {
    color: colors.textMuted,
    fontSize: 11,
    fontWeight: '600',
  },
});
