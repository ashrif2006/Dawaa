import { HttpClient } from "@angular/common/http";
import { computed, inject, Injectable, signal } from "@angular/core";
import { environment } from "../../environments/environment";
import { tap } from "rxjs";


export interface User{
    id:string;
    email:string;
    name:string;
    createAt:string;
};

interface AuthResponse {
    user:User;
    accessToken:string;
}

const TOKEN_KEY = 'dawaa-api';

@Injectable({providedIn:'root'})
export class AuthService{
    private readonly http = inject(HttpClient);

    private readonly _token = signal<string | null>(localStorage.getItem(TOKEN_KEY));
    private readonly _user = signal<User | null >(null);

    readonly token = this._token.asReadonly();
    readonly user = this._user.asReadonly();

    readonly isLoggedIn = computed(()=> this._token() !== null);


    register(body: { name: string; email: string; password: string }) {
        return this.http
        .post<AuthResponse>(`${environment.apiUrl}/auth/register`, body)
        .pipe(tap((res) => this.setSession(res)));
    }

      loadMe() {
        return this.http
        .get<User>(`${environment.apiUrl}/auth/me`)
        .pipe(tap((user) => this._user.set(user)));
    }

      logout() {
        localStorage.removeItem(TOKEN_KEY);
        this._token.set(null);
        this._user.set(null);
    }


    private setSession(res: AuthResponse) {
        localStorage.setItem(TOKEN_KEY, res.accessToken);
        this._token.set(res.accessToken);
        this._user.set(res.user);
  }
}
