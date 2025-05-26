import { Request, Response } from 'express';

// Example controller function
export const getExample = (req: Request, res: Response) => {
    res.send('This is an example response from the controller.');
};

// Export other controller functions as needed