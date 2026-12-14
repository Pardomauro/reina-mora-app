import { Injectable, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PassportStrategy } from '@nestjs/passport';
import { ExtractJwt, Strategy } from 'passport-jwt';
import { PrismaService } from '../../prisma/prisma.service.js';
import type { AuthenticatedAdmin, JwtPayload } from '../interfaces/jwt-payload.interface.js';

@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy) {
  constructor(
    config: ConfigService,
    private readonly prisma: PrismaService,
  ) {
    super({
      jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
      ignoreExpiration: false,
      algorithms: ['HS256'], // solo acepta tokens firmados con el algoritmo que usa la API
      secretOrKey: config.getOrThrow<string>('JWT_SECRET'),
    });
  }

  /** Se ejecuta con un token válido: confirma que el admin siga existiendo y activo. */
  async validate(payload: JwtPayload): Promise<AuthenticatedAdmin> {
    const admin = await this.prisma.admin.findUnique({
      where: { id: payload.sub },
      select: { id: true, email: true, nombre: true, activo: true },
    });
    if (!admin || !admin.activo) {
      throw new UnauthorizedException();
    }
    return { id: admin.id, email: admin.email, nombre: admin.nombre };
  }
}
