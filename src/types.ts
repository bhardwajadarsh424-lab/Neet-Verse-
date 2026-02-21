export interface Course {
  id: number;
  name: string;
  description: string;
  created_at: string;
}

export interface Material {
  id: number;
  course_id: number | null;
  type: 'video' | 'document';
  title: string;
  description: string;
  url: string;
  created_at: string;
}

export interface Question {
  id: number;
  material_id: number;
  question_text: string;
  answer_text: string | null;
  created_at: string;
}
