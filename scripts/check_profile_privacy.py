"""Read-only integration check. First run: lovable auth-session --json --self."""
import json
import re
import unittest
from pathlib import Path
from urllib.request import Request, urlopen


class ProfilePrivacy(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        env = dict(re.findall(r'^(VITE_\w+)="([^"]+)"', Path('.env').read_text(), re.M))
        auth = json.loads((Path.home() / '.cache/lovable-auth/session.json').read_text())
        cls.url = env['VITE_SUPABASE_URL']
        cls.key = env['VITE_SUPABASE_PUBLISHABLE_KEY']
        cls.token = auth['session']['access_token']
        cls.owner = auth['user_id']

    def read_profiles(self, token, query=''):
        request = Request(self.url + '/rest/v1/profiles?select=id' + query,
                          headers={'apikey': self.key, 'Authorization': 'Bearer ' + token})
        with urlopen(request) as response:
            return json.load(response)

    def test_signed_out_cannot_read_profiles(self):
        self.assertEqual(self.read_profiles(self.key), [])

    def test_owner_can_read_own_profile(self):
        self.assertEqual(self.read_profiles(self.token, '&id=eq.' + self.owner), [{'id': self.owner}])

    def test_signed_in_reads_are_owner_scoped(self):
        self.assertEqual(self.read_profiles(self.token), [{'id': self.owner}])
        self.assertEqual(self.read_profiles(self.token, '&id=neq.' + self.owner), [])


if __name__ == '__main__':
    unittest.main()