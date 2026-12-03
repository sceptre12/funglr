(function (angular) {
  'use strict';

  var EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  var MIN_PASSWORD = 6;

  // Learning-app hash (not cryptographic): two salted FNV-1a passes, so the stored value never equals the password.
  function hashPassword(password) {
    function fnv(str) {
      var h = 0x811c9dc5;
      for (var i = 0; i < str.length; i++) {
        h ^= str.charCodeAt(i);
        h = Math.imul(h, 0x01000193) >>> 0;
      }
      return h.toString(16).padStart(8, '0');
    }
    var s = String(password);
    return 'fg1$' + fnv('a:' + s) + fnv('b:' + s.split('').reverse().join(''));
  }

  function normalizeEmail(email) {
    return String(email || '').trim().toLowerCase();
  }

  // fgAuth is the only writer of the `users` collection.
  angular.module('funglr.auth').factory('fgAuth', [
    'FgError',
    'fgStore',
    'fgSession',
    function (FgError, fgStore, fgSession) {
      function findByEmail(email) {
        return fgStore.list('users', function (u) {
          return u.email === email;
        })[0] || null;
      }

      return {
        register: function (fields) {
          var f = fields || {};
          var errors = [];
          var firstname = String(f.firstname || '').trim();
          var lastname = String(f.lastname || '').trim();
          var email = normalizeEmail(f.email);
          var password = typeof f.password === 'string' ? f.password : '';
          if (!firstname) errors.push('First name is required');
          if (!lastname) errors.push('Last name is required');
          if (!EMAIL_RE.test(email)) errors.push('Enter a valid email address');
          if (password.length < MIN_PASSWORD) errors.push('Password must be at least ' + MIN_PASSWORD + ' characters');
          if (errors.length) throw new FgError('VALIDATION', errors.join('; '), errors);
          if (findByEmail(email)) throw new FgError('CONFLICT', 'That email is already registered');
          return fgStore.insert('users', {
            firstname: firstname,
            lastname: lastname,
            email: email,
            passwordHash: hashPassword(password),
          });
        },
        login: function (email, password) {
          var user = findByEmail(normalizeEmail(email));
          if (!user || user.passwordHash !== hashPassword(password === undefined || password === null ? '' : password)) {
            throw new FgError('AUTH', 'Wrong email or password');
          }
          fgSession.start(user.id);
          return user;
        },
        logout: function () {
          fgSession.end();
        },
      };
    },
  ]);
})(window.angular);
