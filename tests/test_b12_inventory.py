"""The qualification gate must reject omitted tests and hidden incomplete work."""
from pathlib import Path
import sys
import unittest

sys.path.insert(0, str(Path(__file__).resolve().parents[1]/'tools'))
from qualify_b12_components import python_problems, node_problems


class InventoryTests(unittest.TestCase):
    def result(self):
        return {'count': 2, 'seen': ['first', 'second'], 'skipped': [], 'failures': 0,
                'errors': 0, 'expectedFailures': 0, 'unexpectedSuccesses': 0}

    def test_complete_python_execution(self):
        self.assertEqual(python_problems(self.result(), ['first','second'], 'linux'), [])

    def test_omitted_python_case_cannot_be_replaced_by_another(self):
        result = self.result()
        result['seen'][1] = 'unrelated'
        self.assertTrue(python_problems(result, ['first','second'], 'linux'))

    def test_python_count_and_duplicate_ids_cannot_pass(self):
        result = self.result()
        result['seen'][1] = 'first'
        self.assertTrue(python_problems(result, ['first'], 'linux'))
        result = self.result()
        result['count'] = 3
        self.assertTrue(python_problems(result, ['first','second'], 'linux'))

    def test_unapproved_skip_and_expected_failure_cannot_pass(self):
        result = self.result()
        result['skipped'] = [{'test':'second','reason':'not implemented'}]
        self.assertTrue(python_problems(result, ['first','second'], 'linux'))
        result = self.result()
        result['expectedFailures'] = 1
        self.assertTrue(python_problems(result, ['first','second'], 'linux'))

    def tap(self):
        return ('# Subtest: alpha\n# Subtest: beta\n# tests 2\n# pass 2\n'
                '# fail 0\n# cancelled 0\n# skipped 0\n# todo 0\n')

    def test_complete_node_execution(self):
        self.assertEqual(node_problems(self.tap(), {'alpha':1,'beta':1}), [])

    def test_node_omission_cannot_hide_behind_green_totals(self):
        self.assertTrue(node_problems(self.tap().replace('beta','unrelated'), {'alpha':1,'beta':1}))
        self.assertTrue(node_problems(self.tap().replace('# tests 2','# tests 0'), {'alpha':1,'beta':1}))

    def test_node_skip_cancellation_todo_and_ambiguous_totals_fail(self):
        for field in ('skipped','cancelled','todo'):
            with self.subTest(field=field):
                self.assertTrue(node_problems(self.tap().replace('# '+field+' 0','# '+field+' 1'), {'alpha':1,'beta':1}))
        self.assertTrue(node_problems(self.tap()+'# pass 2\n', {'alpha':1,'beta':1}))


if __name__ == '__main__':
    unittest.main()
