using UnityEngine;

namespace NexusCity
{
    public sealed class FollowCamera : MonoBehaviour
    {
        [SerializeField] private Transform target;
        [SerializeField] private Vector3 offset = new Vector3(0f, 4.2f, -6.5f);
        [SerializeField] private float smooth = 10f;
        [SerializeField] private float lookHeight = 1.5f;
        private float yaw;
        private float pitch = 12f;
        private Vector2 lookDelta;
        private int lookFinger = -1;

        public void SetTarget(Transform value) => target = value;

        private void LateUpdate()
        {
            if (!target) return;
            ReadTouchLook();
            yaw += lookDelta.x * 0.12f;
            pitch = Mathf.Clamp(pitch - lookDelta.y * 0.08f, -5f, 48f);
            lookDelta = Vector2.zero;

            Quaternion orbit = Quaternion.Euler(pitch, yaw + target.eulerAngles.y, 0f);
            Vector3 desired = target.position + orbit * offset;
            transform.position = Vector3.Lerp(transform.position, desired, smooth * Time.deltaTime);
            transform.LookAt(target.position + Vector3.up * lookHeight);
        }

        private void ReadTouchLook()
        {
            for (int i = 0; i < Input.touchCount; i++)
            {
                Touch t = Input.GetTouch(i);
                if (t.position.x < Screen.width * 0.55f) continue;
                if (t.phase == TouchPhase.Began && lookFinger == -1) lookFinger = t.fingerId;
                if (t.fingerId != lookFinger) continue;
                if (t.phase == TouchPhase.Moved) lookDelta += t.deltaPosition;
                if (t.phase == TouchPhase.Ended || t.phase == TouchPhase.Canceled) lookFinger = -1;
            }
            if (Input.GetMouseButton(1))
                lookDelta += new Vector2(Input.GetAxis("Mouse X") * 18f, Input.GetAxis("Mouse Y") * 18f);
        }
    }
}
