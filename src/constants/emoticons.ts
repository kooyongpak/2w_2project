export const EMOTICONS = [
  { code: 'smile', label: '😊', description: '미소' },
  { code: 'laugh', label: '😂', description: '웃음' },
  { code: 'heart', label: '❤️', description: '하트' },
  { code: 'thumbsup', label: '👍', description: '좋아요' },
  { code: 'fire', label: '🔥', description: '불' },
  { code: 'star', label: '⭐', description: '별' },
  { code: 'clap', label: '👏', description: '박수' },
  { code: 'thinking', label: '🤔', description: '생각' },
  { code: 'cry', label: '😢', description: '울음' },
  { code: 'surprised', label: '😮', description: '놀람' },
  { code: 'cool', label: '😎', description: '멋짐' },
  { code: 'party', label: '🎉', description: '축하' },
] as const;

export type EmoticonCode = (typeof EMOTICONS)[number]['code'];

export const getEmoticonByCode = (code: string) => {
  return EMOTICONS.find((e) => e.code === code);
};

export const getEmoticonLabel = (code: string): string => {
  const emoticon = getEmoticonByCode(code);
  return emoticon?.label || code;
};
