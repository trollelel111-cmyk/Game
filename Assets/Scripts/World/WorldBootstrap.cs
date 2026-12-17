using UnityEngine;

namespace NexusCity
{
    /// <summary>Runtime-generated greybox city for the first playable prototype.</summary>
    public sealed class WorldBootstrap : MonoBehaviour
    {
        [SerializeField] private int seed = 42;
        [SerializeField] private int blocksPerSide = 5;
        [SerializeField] private float blockSpacing = 34f;

        private void Start()
        {
            Random.InitState(seed);
            CreateLighting();
            CreateGround();
            CreateCity();
            CreatePlayer();
        }

        private void CreateLighting()
        {
            RenderSettings.ambientMode = UnityEngine.Rendering.AmbientMode.Flat;
            RenderSettings.ambientLight = new Color(0.48f, 0.52f, 0.62f);
            var sun = new GameObject("Nexus Sun").AddComponent<Light>();
            sun.type = LightType.Directional;
            sun.intensity = 1.2f;
            sun.transform.rotation = Quaternion.Euler(48f, -32f, 0f);
        }

        private void CreateGround()
        {
            var ground = GameObject.CreatePrimitive(PrimitiveType.Plane);
            ground.name = "City Ground";
            ground.transform.localScale = new Vector3(24f, 1f, 24f);
            ground.GetComponent<Renderer>().material = MaterialFor(new Color(0.16f, 0.19f, 0.21f));
        }

        private void CreateCity()
        {
            Material asphalt = MaterialFor(new Color(0.075f, 0.085f, 0.10f));
            Material concrete = MaterialFor(new Color(0.30f, 0.34f, 0.39f));
            Material neon = MaterialFor(new Color(0.08f, 0.72f, 0.92f), true);
            float extent = blocksPerSide * blockSpacing;

            for (int i = -blocksPerSide; i <= blocksPerSide; i++)
            {
                CreateBox("Boulevard X", new Vector3(0f, 0.025f, i * blockSpacing), new Vector3(extent * 2f, 0.05f, 9f), asphalt);
                CreateBox("Boulevard Z", new Vector3(i * blockSpacing, 0.03f, 0f), new Vector3(9f, 0.06f, extent * 2f), asphalt);
                CreateBox("Lane accent", new Vector3(0f, 0.06f, i * blockSpacing), new Vector3(extent * 2f, 0.025f, 0.12f), neon);
            }

            for (int x = -blocksPerSide; x < blocksPerSide; x++)
            for (int z = -blocksPerSide; z < blocksPerSide; z++)
            {
                if (Mathf.Abs(x) <= 1 && Mathf.Abs(z) <= 1) continue;
                float cx = (x + 0.5f) * blockSpacing;
                float cz = (z + 0.5f) * blockSpacing;
                int count = Random.Range(2, 5);
                for (int b = 0; b < count; b++)
                {
                    float w = Random.Range(7f, 13f);
                    float d = Random.Range(7f, 13f);
                    float h = Random.Range(10f, 48f);
                    Vector3 p = new Vector3(cx + Random.Range(-7f, 7f), h * 0.5f, cz + Random.Range(-7f, 7f));
                    CreateBox("Building", p, new Vector3(w, h, d), concrete);
                    if (Random.value > 0.45f)
                        CreateBox("Neon facade", p + new Vector3(0f, Random.Range(-h * 0.25f, h * 0.25f), -d * 0.505f),
                            new Vector3(w * 0.72f, 0.35f, 0.12f), neon);
                }
            }
        }

        private void CreatePlayer()
        {
            var player = GameObject.CreatePrimitive(PrimitiveType.Capsule);
            player.name = "Player";
            player.transform.position = new Vector3(0f, 1.1f, -8f);
            Destroy(player.GetComponent<CapsuleCollider>());
            var motor = player.AddComponent<CharacterController>();
            motor.height = 2f;
            motor.radius = 0.42f;
            player.AddComponent<ThirdPersonController>();

            var cameraObject = new GameObject("Main Camera");
            cameraObject.tag = "MainCamera";
            var camera = cameraObject.AddComponent<Camera>();
            camera.fieldOfView = 68f;
            cameraObject.AddComponent<AudioListener>();
            var follow = cameraObject.AddComponent<FollowCamera>();
            follow.SetTarget(player.transform);
            cameraObject.transform.position = player.transform.position + new Vector3(0f, 4f, -6f);
            cameraObject.transform.LookAt(player.transform);
        }

        private static void CreateBox(string name, Vector3 position, Vector3 scale, Material material)
        {
            var box = GameObject.CreatePrimitive(PrimitiveType.Cube);
            box.name = name;
            box.transform.position = position;
            box.transform.localScale = scale;
            box.GetComponent<Renderer>().sharedMaterial = material;
        }

        private static Material MaterialFor(Color color, bool emissive = false)
        {
            Shader shader = Shader.Find("Universal Render Pipeline/Lit");
            if (!shader) shader = Shader.Find("Standard");
            var material = new Material(shader);
            material.color = color;
            if (emissive)
            {
                material.EnableKeyword("_EMISSION");
                material.SetColor("_EmissionColor", color * 1.8f);
            }
            return material;
        }
    }
}
