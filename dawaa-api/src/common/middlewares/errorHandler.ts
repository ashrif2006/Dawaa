import { ErrorRequestHandler, RequestHandler } from "express";
import { ZodError } from "zod";
import { AppError } from "../errors/AppError.js";
import multer from 'multer';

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
    if (err instanceof multer.MulterError) {
        const messages: Record<string, string> = {
        LIMIT_FILE_SIZE: 'Image is too large (max 5MB)',
        LIMIT_FILE_COUNT: 'Too many files in one request',
        LIMIT_UNEXPECTED_FILE: 'Unexpected field. Use the field name "photos"',
        };
        const status = err.code === 'LIMIT_FILE_SIZE' ? 413 : 400;
        return res.status(status).json({ message: messages[err.code] ?? err.message });
   }

    console.error(err);
    res.status(500).json({ message: 'Something went wrong' });
};