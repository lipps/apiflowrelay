import { describe, it, expect } from 'node:test';
import request from 'request';

const baseUrl = 'http://localhost:3000/api';

describe('认证测试', () => {
  let authToken;

  it('用户注册', (done) => {
    request.post(`${baseUrl}/auth/register`, {
      json: {
        username: 'testuser_' + Date.now(),
        email: 'test' + Date.now() + '@example.com',
        password: 'password123'
      }
    }, (err, res, body) => {
      if (err) throw err;
      expect(res.statusCode).toBe(201);
      expect(body.success).toBe(true);
      done();
    });
  });

  it('用户登录', (done) => {
    const username = 'testuser_' + Date.now();
    const email = 'test' + Date.now() + '@example.com';
    const password = 'password123';

    request.post(`${baseUrl}/auth/register`, { json: { username, email, password } }, () => {
      request.post(`${baseUrl}/auth/login`, {
        json: { username, password }
      }, (err, res, body) => {
        if (err) throw err;
        expect(res.statusCode).toBe(200);
        expect(body.success).toBe(true);
        authToken = body.data.token;
        done();
      });
    });
  });

  it('获取用户信息', (done) => {
    request.get(`${baseUrl}/auth/profile`, {
      headers: {
        'Authorization': `Bearer ${authToken}`
      }
    }, (err, res, body) => {
      if (err) throw err;
      expect(res.statusCode).toBe(200);
      const data = JSON.parse(body);
      expect(data.success).toBe(true);
      done();
    });
  });

  it('修改密码', (done) => {
    const username = 'testuser_' + Date.now();
    const email = 'test' + Date.now() + '@example.com';
    const password = 'password123';

    request.post(`${baseUrl}/auth/register`, { json: { username, email, password } }, () => {
      request.post(`${baseUrl}/auth/login`, {
        json: { username, password }
      }, (err, res, body) => {
        if (err) throw err;
        const token = body.data.token;

        request.put(`${baseUrl}/auth/change-password`, {
          headers: {
            'Authorization': `Bearer ${token}`
          },
          json: {
            oldPassword: password,
            newPassword: 'newpassword123'
          }
        }, (err, res, body) => {
          if (err) throw err;
          expect(res.statusCode).toBe(200);
          expect(body.success).toBe(true);
          done();
        });
      });
    });
  });
});
