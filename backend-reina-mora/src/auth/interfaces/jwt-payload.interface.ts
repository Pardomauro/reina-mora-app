export interface JwtPayload {
  sub: number; // id del admin
  email: string;
}

export interface AuthenticatedAdmin {
  id: number;
  email: string;
  nombre: string;
}
