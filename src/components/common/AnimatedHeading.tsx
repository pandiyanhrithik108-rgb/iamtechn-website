import React from 'react';

interface AnimatedHeadingProps {
  as?: 'h1' | 'h2' | 'h3' | 'h4';
  align?: 'left' | 'center' | 'right';
  className?: string;
  children: React.ReactNode;
}

export const AnimatedHeading: React.FC<AnimatedHeadingProps> = ({
  as: Tag = 'h2',
  align = 'left',
  className = '',
  children,
}) => {
  const alignClass =
    align === 'center'
      ? 'text-center'
      : align === 'right'
        ? 'text-right'
        : 'text-left';

  return <Tag className={`${alignClass} ${className}`.trim()}>{children}</Tag>;
};
