-- Add 'unknown' option to mbti enum
ALTER TABLE `user_profiles` MODIFY COLUMN `mbti` enum(
  'INTJ','INTP','ENTJ','ENTP',
  'INFJ','INFP','ENFJ','ENFP',
  'ISTJ','ISFJ','ESTJ','ESFJ',
  'ISTP','ISFP','ESTP','ESFP',
  'unknown'
) DEFAULT NULL;
