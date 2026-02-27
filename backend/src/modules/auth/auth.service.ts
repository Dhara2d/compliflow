import { Injectable, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import * as bcrypt from 'bcrypt';
import { User, UserDocument } from '../users/user.schema';

@Injectable()
export class AuthService {
    constructor(
        @InjectModel(User.name) private userModel: Model<UserDocument>,
        private jwtService: JwtService,
    ) { }

    async validateUser(email: string, pass: string): Promise<any> {
        console.log(`[LOGIN ATTEMPT] email: ${email}, pass: ${pass}`);
        const user = await this.userModel.findOne({ email }).exec();
        console.log(`[LOGIN ATTEMPT] user found: ${!!user}`);
        if (user) {
            const isMatch = await bcrypt.compare(pass, user.passwordHash);
            console.log(`[LOGIN ATTEMPT] bcrypt match: ${isMatch}`);
            if (isMatch) {
                const { passwordHash, ...result } = user.toObject();
                return result;
            }
        }
        return null;
    }

    async login(user: any) {
        const payload = {
            email: user.email,
            sub: user._id,
            tenantId: user.tenantId,
            roleId: user.roleId
        };
        return {
            access_token: this.jwtService.sign(payload),
            user: {
                _id: user._id,
                email: user.email,
                role: 'admin', // mocked for demo purposes
                tenantId: user.tenantId
            }
        };
    }
}
