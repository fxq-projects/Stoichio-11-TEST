"""Test transport and structured fields without generating student-facing content."""
import base64, io, json, sys
from pathlib import Path
from unittest.mock import patch
from PIL import Image
from jsonschema import Draft202012Validator
sys.path.insert(0,str(Path(__file__).resolve().parents[1]/'server'))
from app import chat, tasks
from schema import schema
for task in tasks:
    for fmt in ['Mixed','Multiple selection','Graph analysis','True or false','Short written response']:
        spec=schema(dict(task=task,count=2,format=fmt))
        Draft202012Validator.check_schema(spec)
        assert not Draft202012Validator(spec).is_valid({})
buf=io.BytesIO()
Image.new('RGB',(8,8)).save(buf,'PNG')
with patch('urllib.request.build_opener') as proxy:
    opener=proxy.return_value
    opener.open.return_value.__enter__.return_value.read.return_value=b'{"choices":[{"message":{"content":"{}"}}]}'
    assert chat(dict(task='Ask',images=[base64.b64encode(buf.getvalue()).decode()],history=[{'role':'You','text':'A'}],message='B'))=={}
    req=opener.open.call_args.args[0]
    assert req.full_url=='http://127.0.0.1:8080/v1/chat/completions'
    data=json.loads(req.data)
    body=data['messages'][1]['content']
    assert body[1]['image_url']['url'].startswith('data:image/jpeg;base64,')
    assert json.loads(body[0]['text'])['history'][0]['text']=='A'
    assert data['response_format']['type']=='json_schema'
print('Transport and 40 schema checks passed')
