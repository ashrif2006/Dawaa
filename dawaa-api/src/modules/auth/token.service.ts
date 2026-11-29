import jwt, { type SignOptions } from 'jsonwebtoken';
import { AppError } from '../../common/errors/AppError.js';

export class TokenService{
    constructor(private readonly secret:string , private readonly expiresIn:string){}

    signAccess(userId:string):string {
        return jwt.sign({},this.secret,{
            algorithm:'HS256',
            subject:userId,
            expiresIn:this.expiresIn as SignOptions['expiresIn'],
        });
    }

    verifyAccess(token:string):{userId:string}{
        try{
              const payload = jwt.verify(token, this.secret, { algorithms: ['HS256'] });
              if(typeof payload === 'string' || !payload.sub) throw new Error('bad payload');
              return {userId:payload.sub};
        }catch{
            throw new AppError(401,'invalid or expired token');
        }
    }
}