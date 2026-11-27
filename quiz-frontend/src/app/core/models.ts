export type Role = 'STUDENT' | 'TEACHER';

export interface Session {
  token: string;
  email: string;
  role: Role;
}