using UnityEngine;

namespace NexusCity
{
    [RequireComponent(typeof(CharacterController))]
    public sealed class ThirdPersonController : MonoBehaviour
    {
        [Header("Movement")]
        [SerializeField] private float walkSpeed = 5.5f;
        [SerializeField] private float sprintSpeed = 8.5f;
        [SerializeField] private float turnSharpness = 14f;
        [SerializeField] private float gravity = -22f;
        [SerializeField] private Transform cameraTransform;

        private CharacterController motor;
        private Vector3 verticalVelocity;
        private Vector2 touchMove;
        private int moveFinger = -1;
        private bool sprintHeld;

        private void Awake()
        {
            motor = GetComponent<CharacterController>();
            if (!cameraTransform && Camera.main) cameraTransform = Camera.main.transform;
        }

        private void Update()
        {
            Vector2 input = ReadMoveInput();
            Vector3 forward = cameraTransform ? Vector3.ProjectOnPlane(cameraTransform.forward, Vector3.up).normalized : Vector3.forward;
            Vector3 right = cameraTransform ? Vector3.ProjectOnPlane(cameraTransform.right, Vector3.up).normalized : Vector3.right;
            Vector3 direction = Vector3.ClampMagnitude(forward * input.y + right * input.x, 1f);

            if (direction.sqrMagnitude > 0.001f)
            {
                Quaternion target = Quaternion.LookRotation(direction, Vector3.up);
                transform.rotation = Quaternion.Slerp(transform.rotation, target, turnSharpness * Time.deltaTime);
            }

            float speed = sprintHeld || Input.GetKey(KeyCode.LeftShift) ? sprintSpeed : walkSpeed;
            motor.Move(direction * speed * Time.deltaTime);
            if (motor.isGrounded && verticalVelocity.y < 0f) verticalVelocity.y = -2f;
            verticalVelocity.y += gravity * Time.deltaTime;
            motor.Move(verticalVelocity * Time.deltaTime);
        }

        private Vector2 ReadMoveInput()
        {
            Vector2 keyboard = new Vector2(Input.GetAxisRaw("Horizontal"), Input.GetAxisRaw("Vertical"));
            if (keyboard.sqrMagnitude > 0.01f) return Vector2.ClampMagnitude(keyboard, 1f);

            Vector2 result = Vector2.zero;
            for (int i = 0; i < Input.touchCount; i++)
            {
                Touch t = Input.GetTouch(i);
                if (t.position.x > Screen.width * 0.55f) continue;
                if (t.phase == TouchPhase.Began && moveFinger == -1) moveFinger = t.fingerId;
                if (t.fingerId != moveFinger) continue;
                if (t.phase == TouchPhase.Ended || t.phase == TouchPhase.Canceled) { moveFinger = -1; continue; }
                Vector2 origin = new Vector2(Screen.width * 0.22f, Screen.height * 0.22f);
                result = Vector2.ClampMagnitude((t.position - origin) / (Screen.height * 0.16f), 1f);
            }
            return result;
        }

        public void SetSprint(bool held) => sprintHeld = held;
    }
}
