export declare const config: {
    env: string;
    port: number;
    jwt: {
        secret: string;
        expiresIn: string;
    };
    email: {
        host: string;
        port: number;
        secure: boolean;
        user: string;
        password: string;
        defaultFrom: string;
    };
    upload: {
        maxFileSize: number;
        allowedFileTypes: string[];
    };
    database: {
        url: string;
    };
};
