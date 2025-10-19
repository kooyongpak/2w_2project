'use client';

import { EMOTICONS } from '@/constants/emoticons';

interface EmoticonPickerProps {
  onSelect: (emoticonCode: string) => void;
  onClose: () => void;
}

export const EmoticonPicker = ({ onSelect, onClose }: EmoticonPickerProps) => {
  const handleSelect = (code: string) => {
    onSelect(code);
    onClose();
  };

  return (
    <div className="absolute bottom-full left-0 right-0 mb-2 bg-white border rounded-lg shadow-lg p-4 z-20">
      <div className="flex items-center justify-between mb-3">
        <h3 className="text-sm font-semibold text-gray-700">이모티콘 선택</h3>
        <button
          onClick={onClose}
          className="text-gray-400 hover:text-gray-600 text-sm"
        >
          닫기
        </button>
      </div>

      <div className="grid grid-cols-6 gap-2">
        {EMOTICONS.map((emoticon) => (
          <button
            key={emoticon.code}
            onClick={() => handleSelect(emoticon.code)}
            className="flex items-center justify-center p-3 hover:bg-gray-100 rounded-lg transition-colors"
            title={emoticon.description}
          >
            <span className="text-2xl">{emoticon.label}</span>
          </button>
        ))}
      </div>
    </div>
  );
};
