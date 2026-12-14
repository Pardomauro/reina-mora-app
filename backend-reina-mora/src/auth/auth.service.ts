import { Injectable, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import bcrypt from 'bcrypt';
import { PrismaService } from '../prisma/prisma.service.js';
import { LoginDto } from './dto/login.dto.js';
import type { AuthenticatedAdmin, JwtPayload } from './interfaces/jwt-payload.interface.js';

// Hash de relleno: si el email no existe igual se ejecuta bcrypt.compare,
// así el tiempo de respuesta no revela qué emails están registrados.
const DUMMY_HASH = bcrypt.hashSync('reina-mora-dummy-password', 12);

@Injectable()
export class AuthService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly jwt: JwtService,
  ) {}

  async login(dto: LoginDto): Promise<{ accessToken: string; admin: AuthenticatedAdmin }> {
    const admin = await this.prisma.admin.findUnique({ where: { email: dto.email } });

    const passwordOk = await bcrypt.compare(dto.password, admin?.passwordHash ?? DUMMY_HASH);

    if (!admin || !admin.activo || !passwordOk) {
      throw new UnauthorizedException('Email o contraseña incorrectos');
    }

    const payload: JwtPayload = { sub: admin.id, email: admin.email };
    const accessToken = await this.jwt.signAsync(payload);

    return {
      accessToken,
      admin: { id: admin.id, email: admin.email, nombre: admin.nombre },
    };
  }
}
