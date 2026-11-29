import { ErrorRequestHandler, RequestHandler } from "express";
import { ZodError } from "zod";
import { AppError } from "../errors/AppError.js";


export const notFound:RequestHandler = (_req,res)=>{
    res.status(404).json({message:'Route not found'});
};

export const errorHandler : ErrorRequestHandler = (err,_req,res,_next)=>{
    if(err instanceof ZodError){
        return res.status(400).json({
            message:'validation failed',
            errors:err.issues.map((i)=>({
                field:i.path.join('.'),
                message:i.message
            })),
        });
    }
    if (err instanceof AppError){
        return res.status(err.status).json({message:err.message});
    }
    if (err?.type === 'entity.parse.failed') {
        return res.status(400).json({ message: 'Invalid JSON body' });
    }

    console.error(err);
    res.status(500).json({ message: 'Something went wrong' });
};