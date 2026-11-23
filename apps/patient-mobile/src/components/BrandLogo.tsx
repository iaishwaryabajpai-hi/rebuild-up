import React from 'react';
import { View, StyleSheet } from 'react-native';
import Svg, { G, Path } from 'react-native-svg';

interface BrandLogoProps {
  size?: number;
}

/**
 * Rebuild Up Phoenix Mark from Stitch SVG asset
 * Project #3952673279913247904 / Screen f8c318e610214b84b61a05638fd1ebd9
 */
export const BrandLogo: React.FC<BrandLogoProps> = ({ size = 32 }) => {
  const scale = size / 48;
  return (
    <View style={[styles.container, { width: size, height: size }]}>
      <Svg width={size} height={size} viewBox="0 0 54 54" fill="none">
        <G transform={`scale(${scale * 0.95}) translate(2, 2)`}>
          <Path d="M24 38L32 46L26 48L18 42Z" fill="#3F6B34" opacity={0.85} />
          <Path d="M12 34L20 40L14 42L8 37Z" fill="#5B6960" opacity={0.75} />
          <Path d="M30 26L42 38L34 42L24 32Z" fill="#3F6B34" />
          <Path d="M16 22L28 32L22 36L12 28Z" fill="#3F6B34" opacity={0.9} />
          {/* Central upward thrust core */}
          <Path d="M26 12L34 26L28 30L22 18Z" fill="#6BAA3E" />
          {/* Rising top crest feathers */}
          <Path d="M32 4L38 18L32 20L28 10Z" fill="#6BAA3E" />
          <Path d="M38 10L46 22L40 25L34 16Z" fill="#3F6B34" />
          {/* Mirrored wing fragments right */}
          <Path d="M34 26L44 32L38 36L30 30Z" fill="#6BAA3E" opacity={0.95} />
          <Path d="M42 34L48 40L44 42L36 38Z" fill="#3F6B34" opacity={0.8} />
        </G>
      </Svg>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    justifyContent: 'center',
  },
});
